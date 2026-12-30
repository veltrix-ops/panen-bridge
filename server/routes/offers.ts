/** Route offer (kontribusi supplier): list, terima/tolak, konfirmasi komitmen, dan ajukan perubahan. */
import { Hono } from 'hono'
import { and, eq, sql } from 'drizzle-orm'
import type { Context } from 'hono'
import { requireAuth, requireRole } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { db } from '../db/client.js'
import {
  buyerProfiles,
  buyerRequests,
  panenPools,
  supplierOffers,
  supplierProfiles,
  supplyBatches,
} from '../db/schema.js'
import { computeCommitmentOutcome, isPositiveQuantity, sumCommitted } from '../../shared/quantities.js'
import { COMMITTED_OFFER_STATUSES, EDITABLE_OFFER_STATUSES } from '../../shared/status.js'

/**
 * Fase 4 - keputusan buyer atas offer dan konfirmasi supplier.
 * Semua perubahan status memakai transaksi + row lock pada PanenPool agar
 * komitmen bersamaan tidak menghasilkan over-commit atau jumlah negatif.
 */
export const offerRoutes = new Hono<AppEnv>()

offerRoutes.use('*', requireAuth)

// Di-throw dari dalam transaksi biar rollback, lalu diubah jadi response JSON.
class HttpError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

// Error selain HttpError dilempar lagi ke handler global.
function errorResponse(c: Context<AppEnv>, error: unknown) {
  if (error instanceof HttpError) {
    return c.json({ error: { code: error.code, message: error.message } }, error.status)
  }
  throw error
}

// daftar offer milik supplier yang login, plus info request & pool.
offerRoutes.get('/my', requireRole('supplier'), async (c) => {
  const profile = await db.select().from(supplierProfiles).where(eq(supplierProfiles.userId, c.get('user')!.id)).limit(1)
  if (!profile[0]) return c.json({ data: [] })
  const rows = await db
    .select({
      id: supplierOffers.id,
      status: supplierOffers.status,
      offeredQuantity: supplierOffers.offeredQuantity,
      acceptedQuantity: supplierOffers.acceptedQuantity,
      committedQuantity: supplierOffers.committedQuantity,
      proposedPrice: supplierOffers.proposedPrice,
      rejectionReason: supplierOffers.rejectionReason,
      initialQuantity: supplierOffers.initialQuantity,
      pendingQuantity: supplierOffers.pendingQuantity,
      pendingPrice: supplierOffers.pendingPrice,
      changeDecision: supplierOffers.changeDecision,
      targetQuantity: buyerRequests.targetQuantity,
      deadline: buyerRequests.deadline,
      minRequestQuantity: buyerRequests.minRequestQuantity,
      batchCount: sql<number>`(select count(*) from ${supplyBatches} where ${supplyBatches.supplierOfferId} = ${supplierOffers.id})`.mapWith(Number),
      availabilityDate: supplierOffers.availabilityDate,
      poolId: supplierOffers.panenPoolId,
      requestId: buyerRequests.id,
      poolStatus: panenPools.status,
      intakeOpen: panenPools.intakeOpen,
      requestStatus: buyerRequests.status,
      title: buyerRequests.title,
      unit: buyerRequests.unit,
    })
    .from(supplierOffers)
    .innerJoin(panenPools, eq(supplierOffers.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .where(eq(supplierOffers.supplierProfileId, profile[0].id))
  return c.json({ data: rows })
})

// Buyer setuju: status jadi accepted, belum dihitung komitmen sampai supplier konfirmasi.
async function acceptOffer(c: Context<AppEnv>) {
  const offerId = c.req.param('id')
  if (!offerId) return c.json({ error: { code: 'NOT_FOUND', message: 'Kontribusi tidak ditemukan.' } }, 404)

  const buyerProfile = await db
    .select()
    .from(buyerProfiles)
    .where(eq(buyerProfiles.userId, c.get('user')!.id))
    .limit(1)
  if (!buyerProfile[0]) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil buyer tidak ditemukan.' } }, 404)
  }

  try {
    const result = await db.transaction(async (tx) => {
      const initial = await tx
        .select({ poolId: supplierOffers.panenPoolId })
        .from(supplierOffers)
        .where(eq(supplierOffers.id, offerId))
        .limit(1)
      if (!initial[0]) throw new HttpError(404, 'NOT_FOUND', 'Kontribusi tidak ditemukan.')

      const poolRows = await tx
        .select()
        .from(panenPools)
        .where(eq(panenPools.id, initial[0].poolId))
        .limit(1)
        .for('update')
      const pool = poolRows[0]
      if (!pool) throw new HttpError(404, 'NOT_FOUND', 'PanenPool tidak ditemukan.')

      const offerRows = await tx
        .select()
        .from(supplierOffers)
        .where(eq(supplierOffers.id, offerId))
        .limit(1)
        .for('update')
      const offer = offerRows[0]
      if (!offer) throw new HttpError(404, 'NOT_FOUND', 'Kontribusi tidak ditemukan.')

      const requestRows = await tx
        .select()
        .from(buyerRequests)
        .where(eq(buyerRequests.id, pool.buyerRequestId))
        .limit(1)
        .for('update')
      const request = requestRows[0]
      if (!request) throw new HttpError(404, 'NOT_FOUND', 'Permintaan tidak ditemukan.')

      if (request.buyerProfileId !== buyerProfile[0].id) {
        throw new HttpError(403, 'FORBIDDEN', 'Kontribusi bukan milik permintaan buyer ini.')
      }
      if (pool.closedAt) {
        throw new HttpError(
          409,
          'CLOSED_TRANSACTION',
          'Transaksi sudah ditutup dan tidak dapat diubah.',
        )
      }
      if (!isPositiveQuantity(offer.offeredQuantity)) {
        throw new HttpError(409, 'INVALID_QUANTITY', 'Jumlah kontribusi tidak valid.')
      }
      if (offer.status === 'rejected' || offer.status === 'cancelled' || offer.status === 'failed') {
        throw new HttpError(409, 'INVALID_STATUS', 'Kontribusi sudah ditolak atau dibatalkan.')
      }
      if (offer.status !== 'submitted' && offer.status !== 'pending_approval') {
        throw new HttpError(409, 'INVALID_STATUS', 'Kontribusi sudah diproses.')
      }
      if (request.status !== 'open' && request.status !== 'partially_fulfilled') {
        throw new HttpError(409, 'REQUEST_NOT_OPEN', 'Permintaan sudah tidak menerima kontribusi.')
      }
      if (!pool.intakeOpen || ['target_reached', 'intake_closed', 'completed', 'cancelled'].includes(pool.status)) {
        throw new HttpError(409, 'POOL_CLOSED', 'PanenPool sudah tutup untuk penawaran.')
      }

      await tx
        .update(supplierOffers)
        .set({ status: 'accepted', acceptedQuantity: offer.offeredQuantity })
        .where(and(eq(supplierOffers.id, offerId), eq(supplierOffers.status, offer.status)))

      return { ok: true, status: 'accepted' as const }
    })
    return c.json({ data: result })
  } catch (error) {
    return errorResponse(c, error)
  }
}

// Buyer tolak, alasan opsional. Offer yang sudah dikonfirmasi gak bisa ditolak.
async function rejectOffer(c: Context<AppEnv>) {
  const offerId = c.req.param('id')
  if (!offerId) return c.json({ error: { code: 'NOT_FOUND', message: 'Kontribusi tidak ditemukan.' } }, 404)

  const body = (await c.req.json().catch(() => null)) as { reason?: unknown } | null
  if (body?.reason !== undefined && body?.reason !== null && typeof body.reason !== 'string') {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Pesan penolakan tidak valid.' } }, 400)
  }
  const rejectionReason = typeof body?.reason === 'string' ? body.reason.trim() : ''
  if (rejectionReason.length > 500) {
    return c.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Pesan penolakan maksimal 500 karakter.' } },
      400,
    )
  }

  const buyerProfile = await db
    .select()
    .from(buyerProfiles)
    .where(eq(buyerProfiles.userId, c.get('user')!.id))
    .limit(1)
  if (!buyerProfile[0]) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil buyer tidak ditemukan.' } }, 404)
  }

  try {
    const result = await db.transaction(async (tx) => {
      const initial = await tx
        .select({ poolId: supplierOffers.panenPoolId })
        .from(supplierOffers)
        .where(eq(supplierOffers.id, offerId))
        .limit(1)
      if (!initial[0]) throw new HttpError(404, 'NOT_FOUND', 'Kontribusi tidak ditemukan.')

      const poolRows = await tx
        .select()
        .from(panenPools)
        .where(eq(panenPools.id, initial[0].poolId))
        .limit(1)
        .for('update')
      const pool = poolRows[0]
      if (!pool) throw new HttpError(404, 'NOT_FOUND', 'PanenPool tidak ditemukan.')

      const offerRows = await tx
        .select()
        .from(supplierOffers)
        .where(eq(supplierOffers.id, offerId))
        .limit(1)
        .for('update')
      const offer = offerRows[0]
      if (!offer) throw new HttpError(404, 'NOT_FOUND', 'Kontribusi tidak ditemukan.')

      const requestRows = await tx
        .select()
        .from(buyerRequests)
        .where(eq(buyerRequests.id, pool.buyerRequestId))
        .limit(1)
        .for('update')
      const request = requestRows[0]
      if (!request) throw new HttpError(404, 'NOT_FOUND', 'Permintaan tidak ditemukan.')

      if (request.buyerProfileId !== buyerProfile[0].id) {
        throw new HttpError(403, 'FORBIDDEN', 'Kontribusi bukan milik permintaan buyer ini.')
      }
      if (pool.closedAt) {
        throw new HttpError(
          409,
          'CLOSED_TRANSACTION',
          'Transaksi sudah ditutup dan tidak dapat diubah.',
        )
      }
      if (offer.status === 'committed' || offer.status === 'received' || offer.status === 'harvesting' || offer.status === 'ready_for_pickup' || offer.status === 'partially_received') {
        throw new HttpError(409, 'INVALID_STATUS', 'Kontribusi yang sudah dikonfirmasi tidak dapat ditolak.')
      }
      if (offer.status === 'rejected') {
        throw new HttpError(409, 'INVALID_STATUS', 'Kontribusi sudah ditolak.')
      }
      if (offer.status === 'cancelled' || offer.status === 'failed') {
        throw new HttpError(409, 'INVALID_STATUS', 'Kontribusi sudah tidak aktif.')
      }

      await tx
        .update(supplierOffers)
        .set({
          status: 'rejected',
          acceptedQuantity: null,
          committedQuantity: 0,
          rejectionReason: rejectionReason || null,
          pendingQuantity: null,
          pendingPrice: null,
        })
        .where(and(eq(supplierOffers.id, offerId), eq(supplierOffers.status, offer.status)))

      return { ok: true, status: 'rejected' as const }
    })
    return c.json({ data: result })
  } catch (error) {
    return errorResponse(c, error)
  }
}

// Supplier konfirmasi: titik komitmen masuk hitungan target, rawan race makanya di-lock.
async function confirmCommitment(c: Context<AppEnv>) {
  const offerId = c.req.param('id')
  if (!offerId) return c.json({ error: { code: 'NOT_FOUND', message: 'Kontribusi tidak ditemukan.' } }, 404)

  const profileRows = await db
    .select()
    .from(supplierProfiles)
    .where(eq(supplierProfiles.userId, c.get('user')!.id))
    .limit(1)
  if (!profileRows[0]) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil pemasok tidak ditemukan.' } }, 404)
  }
  const supplierProfile = profileRows[0]

  try {
    const result = await db.transaction(async (tx) => {
      const initial = await tx
        .select({ poolId: supplierOffers.panenPoolId })
        .from(supplierOffers)
        .where(eq(supplierOffers.id, offerId))
        .limit(1)
      if (!initial[0]) throw new HttpError(404, 'NOT_FOUND', 'Kontribusi tidak ditemukan.')

      const poolRows = await tx
        .select()
        .from(panenPools)
        .where(eq(panenPools.id, initial[0].poolId))
        .limit(1)
        .for('update')
      const pool = poolRows[0]
      if (!pool) throw new HttpError(404, 'NOT_FOUND', 'PanenPool tidak ditemukan.')

      const requestRows = await tx
        .select()
        .from(buyerRequests)
        .where(eq(buyerRequests.id, pool.buyerRequestId))
        .limit(1)
        .for('update')
      const request = requestRows[0]
      if (!request) throw new HttpError(404, 'NOT_FOUND', 'Permintaan tidak ditemukan.')

      const offerRows = await tx
        .select()
        .from(supplierOffers)
        .where(eq(supplierOffers.id, offerId))
        .limit(1)
        .for('update')
      const offer = offerRows[0]
      if (!offer) throw new HttpError(404, 'NOT_FOUND', 'Kontribusi tidak ditemukan.')

      if (offer.supplierProfileId !== supplierProfile.id) {
        throw new HttpError(403, 'FORBIDDEN', 'Kontribusi bukan milik Anda.')
      }
      if (pool.closedAt) {
        throw new HttpError(
          409,
          'CLOSED_TRANSACTION',
          'Transaksi sudah ditutup dan tidak dapat diubah.',
        )
      }
      if (offer.status !== 'accepted') {
        throw new HttpError(409, 'INVALID_STATUS', 'Kontribusi harus diterima Buyer terlebih dahulu.')
      }
      if (request.status !== 'open' && request.status !== 'partially_fulfilled') {
        throw new HttpError(409, 'REQUEST_NOT_OPEN', 'Permintaan sudah ditutup atau terpenuhi.')
      }
      if (['target_reached', 'intake_closed', 'completed', 'cancelled'].includes(pool.status)) {
        throw new HttpError(409, 'POOL_CLOSED', 'PanenPool sudah tidak menerima komitmen.')
      }

      const quantity = offer.acceptedQuantity ?? offer.offeredQuantity
      if (!isPositiveQuantity(quantity) || quantity > offer.offeredQuantity) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Kuantitas komitmen tidak valid.')
      }
      if (offer.acceptedQuantity !== null && (!Number.isFinite(offer.acceptedQuantity) || offer.acceptedQuantity < 0)) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Kuantitas yang diterima tidak valid.')
      }

      // lock semua offer di pool biar total komitmen akurat.
      const poolOffers = await tx
        .select()
        .from(supplierOffers)
        .where(eq(supplierOffers.panenPoolId, pool.id))
        .for('update')
      const committed = sumCommitted(
        poolOffers.map((row) => ({
          offeredQuantity: row.offeredQuantity,
          acceptedQuantity: row.acceptedQuantity,
          committedQuantity: row.committedQuantity,
          status: row.status,
        })),
      )
      if (!Number.isFinite(committed) || committed < 0) {
        throw new HttpError(409, 'INVALID_COMMITTED_STATE', 'Total komitmen pool tidak valid.')
      }
      if (committed + quantity > request.targetQuantity) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Konfirmasi akan melebihi target request.')
      }

      await tx
        .update(supplierOffers)
        .set({
          status: 'committed',
          acceptedQuantity: quantity,
          committedQuantity: quantity,
        })
        .where(and(eq(supplierOffers.id, offerId), eq(supplierOffers.status, 'accepted')))

      const newCommitted = committed + quantity
      // status request & pool ikut total komitmen terbaru.
      const outcome = computeCommitmentOutcome(request.targetQuantity, newCommitted)
      await tx
        .update(buyerRequests)
        .set({ status: outcome.requestStatus })
        .where(eq(buyerRequests.id, request.id))
      await tx
        .update(panenPools)
        .set(
          outcome.poolStatus
            ? { status: outcome.poolStatus, intakeOpen: outcome.intakeOpen }
            : { intakeOpen: outcome.intakeOpen },
        )
        .where(eq(panenPools.id, pool.id))

      return {
        ok: true,
        committedQuantity: newCommitted,
        requestStatus: outcome.requestStatus,
        poolStatus: outcome.poolStatus ?? pool.status,
        intakeOpen: outcome.intakeOpen,
      }
    })
    return c.json({ data: result })
  } catch (error) {
    return errorResponse(c, error)
  }
}

// tipe object transaksi Drizzle, diambil dari signature db.transaction.
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

/** Kunci pool, permintaan, dan offer, lalu pastikan offer masih boleh diubah. */
async function lockEditableOffer(tx: Tx, offerId: string) {
  const initial = await tx
    .select({ poolId: supplierOffers.panenPoolId })
    .from(supplierOffers)
    .where(eq(supplierOffers.id, offerId))
    .limit(1)
  if (!initial[0]) throw new HttpError(404, 'NOT_FOUND', 'Kontribusi tidak ditemukan.')
  const [pool] = await tx.select().from(panenPools).where(eq(panenPools.id, initial[0].poolId)).for('update')
  if (!pool) throw new HttpError(404, 'NOT_FOUND', 'PanenPool tidak ditemukan.')
  const [request] = await tx
    .select()
    .from(buyerRequests)
    .where(eq(buyerRequests.id, pool.buyerRequestId))
    .for('update')
  if (!request) throw new HttpError(404, 'NOT_FOUND', 'Permintaan tidak ditemukan.')
  const poolOffers = await tx
    .select()
    .from(supplierOffers)
    .where(eq(supplierOffers.panenPoolId, pool.id))
    .for('update')
  const offer = poolOffers.find((row) => row.id === offerId)!
  if (pool.closedAt) {
    throw new HttpError(409, 'CLOSED_TRANSACTION', 'Transaksi sudah ditutup dan tidak dapat diubah.')
  }
  const batches = await tx
    .select({ id: supplyBatches.id })
    .from(supplyBatches)
    .where(eq(supplyBatches.supplierOfferId, offerId))
    .limit(1)
  if (!(EDITABLE_OFFER_STATUSES as readonly string[]).includes(offer.status) || batches[0]) {
    throw new HttpError(409, 'INVALID_STATUS', 'Kontribusi ini sudah tidak dapat diubah.')
  }
  const committedByOthers = sumCommitted(poolOffers.filter((row) => row.id !== offerId))
  return { pool, request, offer, available: request.targetQuantity - committedByOthers }
}

/** Pemasok mengajukan perubahan; nilai lama tetap berlaku sampai buyer memutuskan. */
offerRoutes.patch('/:id', requireRole('supplier'), async (c) => {
  const offerId = c.req.param('id')
  const body = (await c.req.json().catch(() => null)) as { quantity?: unknown; price?: unknown } | null
  const quantity = Number(body?.quantity)
  const price = Number(body?.price)
  if (!isPositiveQuantity(quantity) || !isPositiveQuantity(price)) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Jumlah dan harga per kg wajib diisi.' } }, 400)
  }
  const [profile] = await db
    .select({ id: supplierProfiles.id })
    .from(supplierProfiles)
    .where(eq(supplierProfiles.userId, c.get('user')!.id))
    .limit(1)

  try {
    await db.transaction(async (tx) => {
      const { request, offer, available } = await lockEditableOffer(tx, offerId)
      if (offer.supplierProfileId !== profile?.id) {
        throw new HttpError(403, 'FORBIDDEN', 'Kontribusi bukan milik Anda.')
      }
      if (quantity === offer.offeredQuantity && price === offer.proposedPrice) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Belum ada yang diubah.')
      }
      if (request.minRequestQuantity && quantity < request.minRequestQuantity) {
        throw new HttpError(400, 'VALIDATION_ERROR', `Kontribusi minimal ${request.minRequestQuantity} ${request.unit}.`)
      }
      if (quantity > available) {
        throw new HttpError(400, 'VALIDATION_ERROR', `Kontribusi maksimal ${available} ${request.unit}.`)
      }
      await tx
        .update(supplierOffers)
        .set({ pendingQuantity: quantity, pendingPrice: price, changeDecision: null })
        .where(eq(supplierOffers.id, offerId))
    })
    return c.json({ data: { ok: true } })
  } catch (error) {
    return errorResponse(c, error)
  }
})

// Buyer terima/tolak perubahan yang diajukan supplier.
async function decideChange(c: Context<AppEnv>, decision: 'accepted' | 'rejected') {
  const offerId = c.req.param('id')!
  const [profile] = await db
    .select({ id: buyerProfiles.id })
    .from(buyerProfiles)
    .where(eq(buyerProfiles.userId, c.get('user')!.id))
    .limit(1)

  try {
    await db.transaction(async (tx) => {
      const { pool, request, offer, available } = await lockEditableOffer(tx, offerId)
      if (request.buyerProfileId !== profile?.id) {
        throw new HttpError(403, 'FORBIDDEN', 'Kontribusi bukan milik permintaan Anda.')
      }
      const quantity = offer.pendingQuantity
      if (quantity === null) throw new HttpError(409, 'NO_CHANGE', 'Tidak ada perubahan yang menunggu.')
      const cleared = { pendingQuantity: null, pendingPrice: null, changeDecision: decision }
      if (decision === 'rejected') {
        await tx.update(supplierOffers).set(cleared).where(eq(supplierOffers.id, offerId))
        return
      }
      if (quantity > available) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Perubahan akan melebihi target permintaan.')
      }
      const committed = (COMMITTED_OFFER_STATUSES as readonly string[]).includes(offer.status)
      await tx
        .update(supplierOffers)
        .set({
          ...cleared,
          offeredQuantity: quantity,
          proposedPrice: offer.pendingPrice,
          acceptedQuantity: offer.acceptedQuantity === null ? null : quantity,
          committedQuantity: committed ? quantity : 0,
        })
        .where(eq(supplierOffers.id, offerId))
      if (!committed) return

      // Jumlah terkumpul berubah: status permintaan dan penerimaan pool ikut disesuaikan.
      const outcome = computeCommitmentOutcome(request.targetQuantity, request.targetQuantity - available + quantity)
      if (['open', 'partially_fulfilled', 'fulfilled'].includes(request.status)) {
        await tx.update(buyerRequests).set({ status: outcome.requestStatus }).where(eq(buyerRequests.id, request.id))
      }
      if (outcome.poolStatus) {
        await tx
          .update(panenPools)
          .set({ status: outcome.poolStatus, intakeOpen: false })
          .where(eq(panenPools.id, pool.id))
      } else if (pool.status === 'target_reached') {
        await tx.update(panenPools).set({ status: 'open', intakeOpen: true }).where(eq(panenPools.id, pool.id))
      }
    })
    return c.json({ data: { ok: true } })
  } catch (error) {
    return errorResponse(c, error)
  }
}

// endpoint aksi: tipis, logikanya ada di fungsi di atas.
offerRoutes.post('/:id/change/accept', requireRole('buyer'), (c) => decideChange(c, 'accepted'))
offerRoutes.post('/:id/change/reject', requireRole('buyer'), (c) => decideChange(c, 'rejected'))

offerRoutes.post('/:id/accept', requireRole('buyer'), (c) => acceptOffer(c))

offerRoutes.post('/:id/reject', requireRole('buyer'), (c) => rejectOffer(c))

offerRoutes.post('/:id/confirm-commitment', requireRole('supplier'), (c) => confirmCommitment(c))
