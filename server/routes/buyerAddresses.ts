/** CRUD buku alamat pengiriman milik buyer. */
import { Hono } from 'hono'
import type { Context } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { and, desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { requireRole } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { db } from '../db/client.js'
import { buyerAddresses, buyerProfiles } from '../db/schema.js'
import { resolveDeliveryAddress } from '../services/deliveryAddress.js'
import { WilayahUnavailableError } from '../services/wilayah.js'
import { deliveryAddressInputSchema } from '../../shared/address.js'

// batas alamat per buyer.
const MAX_ADDRESSES = 10

export const buyerAddressRoutes = new Hono<AppEnv>()
buyerAddressRoutes.use('*', requireRole('buyer'))

// shortcut response error dengan format standar.
const fail = (c: Context<AppEnv>, status: 400 | 404 | 409 | 502, message: string) =>
  c.json({ error: { code: 'ADDRESS_ERROR', message } }, status)

// userId ke id profil buyer; string kosong kalau belum ada.
async function profileId(userId: string) {
  const rows = await db
    .select({ id: buyerProfiles.id })
    .from(buyerProfiles)
    .where(eq(buyerProfiles.userId, userId))
    .limit(1)
  return rows[0]?.id ?? ''
}

/** Selalu difilter dengan pemilik, sehingga alamat pembeli lain tidak bisa disentuh. */
const list = (owner: string) =>
  db
    .select({
      id: buyerAddresses.id,
      label: buyerAddresses.label,
      isDefault: buyerAddresses.isDefault,
      address: buyerAddresses.address,
    })
    .from(buyerAddresses)
    .where(eq(buyerAddresses.buyerProfileId, owner))
    .orderBy(desc(buyerAddresses.isDefault), desc(buyerAddresses.createdAt))

// filter gabungan pemilik + id, dipakai tiap update/delete.
const owned = (owner: string, id: string) =>
  and(eq(buyerAddresses.buyerProfileId, owner), eq(buyerAddresses.id, id))

const bodySchema = z.object({
  label: z.string().trim().min(1).max(60),
  address: deliveryAddressInputSchema,
})
const validate = zValidator('json', bodySchema, (result, c) => {
  if (!result.success) return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Alamat tidak valid.' } }, 400)
})

// Satu handler buat create (tanpa id) dan update (ada id).
async function save(c: Context<AppEnv>, body: z.output<typeof bodySchema>, id?: string) {
  const owner = await profileId(c.get('user')!.id)
  if (!owner) return fail(c, 404, 'Profil pembeli tidak ditemukan.')
  const rows = await list(owner)
  if (id && !rows.some((row) => row.id === id)) return fail(c, 404, 'Alamat tidak ditemukan.')
  if (!id && rows.length >= MAX_ADDRESSES) return fail(c, 409, `Maksimal ${MAX_ADDRESSES} alamat.`)
  let address
  try {
    // wilayah divalidasi di server; API wilayah down jadi 502.
    address = await resolveDeliveryAddress(body.address)
  } catch (error) {
    if (!(error instanceof WilayahUnavailableError)) throw error
    return fail(c, 502, error.message)
  }
  if (!address) return fail(c, 400, 'Wilayah alamat tidak valid.')
  const { label } = body
  if (id) await db.update(buyerAddresses).set({ label, address }).where(owned(owner, id))
  else {
    await db
      .insert(buyerAddresses)
      // alamat pertama otomatis jadi utama.
      .values({ buyerProfileId: owner, label, address, isDefault: rows.length === 0 })
  }
  return c.json({ data: await list(owner) }, id ? 200 : 201)
}

buyerAddressRoutes.get('/', async (c) => c.json({ data: await list(await profileId(c.get('user')!.id)) }))
buyerAddressRoutes.post('/', validate, (c) => save(c, c.req.valid('json')))
buyerAddressRoutes.put('/:id', validate, (c) => save(c, c.req.valid('json'), c.req.param('id')))

// ganti alamat utama dalam satu transaksi, jadi gak pernah ada dua default.
buyerAddressRoutes.post('/:id/default', async (c) => {
  const owner = await profileId(c.get('user')!.id)
  const id = c.req.param('id')
  if (!(await list(owner)).some((row) => row.id === id)) return fail(c, 404, 'Alamat tidak ditemukan.')
  await db.transaction(async (tx) => {
    await tx.update(buyerAddresses).set({ isDefault: false }).where(eq(buyerAddresses.buyerProfileId, owner))
    await tx.update(buyerAddresses).set({ isDefault: true }).where(owned(owner, id))
  })
  return c.json({ data: await list(owner) })
})

// kalau yang dihapus alamat utama, alamat berikutnya naik jadi utama.
buyerAddressRoutes.delete('/:id', async (c) => {
  const owner = await profileId(c.get('user')!.id)
  const id = c.req.param('id')
  const target = (await list(owner)).find((row) => row.id === id)
  if (!target) return fail(c, 404, 'Alamat tidak ditemukan.')
  await db.delete(buyerAddresses).where(owned(owner, id))
  const [next] = await list(owner)
  if (target.isDefault && next) {
    await db.update(buyerAddresses).set({ isDefault: true }).where(owned(owner, next.id))
  }
  return c.json({ data: await list(owner) })
})
