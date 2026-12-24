import { Hono } from 'hono'
import type { Context } from 'hono'
import { and, eq, like, or, sql } from 'drizzle-orm'
import { requireAuth, requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { db } from '../db/client'
import { buyerRequests, commodities, panenPools, regions, supplierOffers, supplierProfiles } from '../db/schema'
import { getPoolSummary } from '../repositories/poolSummary'
import { notImplemented } from './helpers'

/**
 * Template Fase 4–5 — PanenPool & PanenProof (baca).
 * TODO(P4.19–P4.24, P5.3–P5.10): agregasi tiga metrik dari offer & batch.
 */
export const poolRoutes = new Hono<AppEnv>()

poolRoutes.use('*', requireAuth)

async function submitOffer(c: Context<AppEnv>) {
  const poolId = c.req.param('id')
  if (!poolId) return c.json({ error: { code: 'NOT_FOUND', message: 'PanenPool tidak ditemukan.' } }, 404)
  const body = await c.req.json().catch(() => null) as {
    offeredQuantity?: number
    proposedPrice?: number
    availabilityDate?: string
    notes?: string
  } | null
  const offeredQuantity = Number(body?.offeredQuantity)
  if (!body || !Number.isFinite(offeredQuantity) || offeredQuantity <= 0) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Quantity penawaran tidak valid.' } }, 400)
  }
  const availabilityDate = body.availabilityDate
  if (availabilityDate && !/^\d{4}-\d{2}-\d{2}$/.test(availabilityDate)) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Tanggal ketersediaan tidak valid.' } }, 400)
  }

  const poolRows = await db.select().from(panenPools).where(eq(panenPools.id, poolId)).limit(1)
  if (!poolRows[0] || !poolRows[0].intakeOpen) {
    return c.json({ error: { code: 'POOL_CLOSED', message: 'PanenPool sudah tutup untuk penawaran.' } }, 409)
  }
  const requestRows = await db.select().from(buyerRequests).where(eq(buyerRequests.id, poolRows[0].buyerRequestId)).limit(1)
  const request = requestRows[0]
  if (!request || request.status !== 'open') {
    return c.json({ error: { code: 'REQUEST_CLOSED', message: 'Permintaan sudah tidak menerima penawaran.' } }, 409)
  }
  if (request.minRequestQuantity && offeredQuantity < request.minRequestQuantity) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: `Offer minimal ${request.minRequestQuantity} ${request.unit}.` } }, 400)
  }

  const summary = await getPoolSummary(poolId)
  const remaining = summary ? summary.totals.targetQuantity - summary.totals.committedQuantity : request.targetQuantity
  if (offeredQuantity > remaining) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: `Offer maksimal ${remaining} ${request.unit}.` } }, 400)
  }

  const user = c.get('user')!
  const supplierProfileRows = await db.select().from(supplierProfiles).where(eq(supplierProfiles.userId, user.id)).limit(1)
  if (!supplierProfileRows[0]) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil supplier tidak ditemukan.' } }, 404)
  }
  await db.insert(supplierOffers).values({
    panenPoolId: poolId,
    supplierProfileId: supplierProfileRows[0].id,
    offeredQuantity,
    proposedPrice: body.proposedPrice,
    availabilityDate,
    notes: body.notes,
    status: 'submitted',
  })
  return c.json({ data: { ok: true } }, 201)
}

poolRoutes.get('/requests', requireRole('supplier'), async (c) => {
  const search = c.req.query('search')?.trim()
  const province = c.req.query('province')
  const regency = c.req.query('regency')
  const district = c.req.query('district')
  const minQuantity = Number(c.req.query('minQuantity') || 0)
  const maxQuantity = Number(c.req.query('maxQuantity') || 0)

  const conditions = [eq(buyerRequests.status, 'open')]
  if (province) conditions.push(eq(buyerRequests.regionProvinceCode, province))
  if (regency) conditions.push(eq(buyerRequests.regionRegencyCode, regency))
  if (district) conditions.push(eq(buyerRequests.regionDistrictCode, district))
  if (search) conditions.push(or(like(buyerRequests.title, `%${search}%`), like(commodities.name, `%${search}%`))!)
  if (minQuantity > 0) conditions.push(sql`${buyerRequests.minRequestQuantity} >= ${minQuantity}`)
  if (maxQuantity > 0) conditions.push(sql`${buyerRequests.targetQuantity} <= ${maxQuantity}`)

  const rows = await db
    .select({
      id: buyerRequests.id,
      title: buyerRequests.title,
      commodity: commodities.name,
      targetQuantity: buyerRequests.targetQuantity,
      minRequestQuantity: buyerRequests.minRequestQuantity,
      unit: buyerRequests.unit,
      destination: buyerRequests.destination,
      deadline: buyerRequests.deadline,
      status: buyerRequests.status,
      provinceCode: buyerRequests.regionProvinceCode,
      regencyCode: buyerRequests.regionRegencyCode,
      districtCode: buyerRequests.regionDistrictCode,
      useServiceProvider: buyerRequests.useServiceProvider,
    })
    .from(buyerRequests)
    .innerJoin(commodities, eq(buyerRequests.commodityId, commodities.id))
    .where(and(...conditions))
  return c.json({ data: rows })
})

poolRoutes.get('/regions', async (c) => {
  const rows = await db.select().from(regions)
  return c.json({ data: rows })
})

poolRoutes.get('/requests/:id', async (c) => {
  const requestId = c.req.param('id')
  const poolRows = await db.select().from(panenPools).where(eq(panenPools.buyerRequestId, requestId)).limit(1)
  if (!poolRows[0]) return c.json({ error: { code: 'NOT_FOUND', message: 'PanenPool tidak ditemukan.' } }, 404)
  const summary = await getPoolSummary(poolRows[0].id)
  return c.json({ data: summary })
})

poolRoutes.get('/:id', async (c) => {
  const summary = await getPoolSummary(c.req.param('id'))
  if (!summary) return c.json({ error: { code: 'NOT_FOUND', message: 'PanenPool tidak ditemukan.' } }, 404)
  return c.json({ data: summary })
})

poolRoutes.get('/:id/offers', (c) =>
  notImplemented(c, 'Fase 4', 'Daftar offer pool belum diambil dari database (P4.7).'),
)

poolRoutes.post('/:id/offers', requireRole('supplier'), (c) =>
  submitOffer(c),
)

poolRoutes.get('/:id/batches', (c) =>
  notImplemented(c, 'Fase 5', 'Daftar batch pool belum diambil dari database (P5.3–P5.6).'),
)

poolRoutes.get('/:id/proof', (c) =>
  notImplemented(c, 'Fase 5', 'Ringkasan PanenProof (received/passed/rejected/pass rate) belum dihitung (P5.9).'),
)

poolRoutes.post('/:id/reopen', requireRole('buyer', 'admin'), (c) =>
  notImplemented(c, 'Fase 4', 'Buka kembali intake pool belum diaktifkan (PRD §11.3).'),
)
