import { Hono } from 'hono'
import { and, eq } from 'drizzle-orm'
import type { Context } from 'hono'
import { requireAuth, requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { db } from '../db/client'
import {
  buyerProfiles,
  buyerRequests,
  commodities,
  panenPools,
  supplierOffers,
  supplierProfiles,
} from '../db/schema'
import { computeCommitmentOutcome, isPositiveQuantity, sumCommitted } from '../../shared/quantities'

/**
 * Fase 4 - keputusan buyer atas offer dan konfirmasi supplier.
 * Semua perubahan status memakai transaksi + row lock pada PanenPool agar
 * komitmen bersamaan tidak menghasilkan over-commit atau jumlah negatif.
 */
export const offerRoutes = new Hono<AppEnv>()

offerRoutes.use('*', requireAuth)

class HttpError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

function errorResponse(c: Context<AppEnv>, error: unknown) {
  if (error instanceof HttpError) {
    return c.json({ error: { code: error.code, message: error.message } }, error.status)
  }
  throw error
}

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
      availabilityDate: supplierOffers.availabilityDate,
      poolId: supplierOffers.panenPoolId,
      requestId: buyerRequests.id,
      poolStatus: panenPools.status,
      intakeOpen: panenPools.intakeOpen,
      requestStatus: buyerRequests.status,
      title: buyerRequests.title,
      commodity: commodities.name,
      unit: buyerRequests.unit,
    })
    .from(supplierOffers)
    .innerJoin(panenPools, eq(supplierOffers.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .innerJoin(commodities, eq(buyerRequests.commodityId, commodities.id))
    .where(eq(supplierOffers.supplierProfileId, profile[0].id))
  return c.json({ data: rows })
})

async function acceptOffer(c: Context<AppEnv>) {
  const offerId = c.req.param('id')
  if (!offerId) return c.json({ error: { code: 'NOT_FOUND', message: 'Offer tidak ditemukan.' } }, 404)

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
      if (!initial[0]) throw new HttpError(404, 'NOT_FOUND', 'Offer tidak ditemukan.')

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
      if (!offer) throw new HttpError(404, 'NOT_FOUND', 'Offer tidak ditemukan.')

      const requestRows = await tx
        .select()
        .from(buyerRequests)
        .where(eq(buyerRequests.id, pool.buyerRequestId))
        .limit(1)
        .for('update')
      const request = requestRows[0]
      if (!request) throw new HttpError(404, 'NOT_FOUND', 'Permintaan tidak ditemukan.')

      if (request.buyerProfileId !== buyerProfile[0].id) {
        throw new HttpError(403, 'FORBIDDEN', 'Offer bukan milik permintaan buyer ini.')
      }
      if (pool.closedAt) {
        throw new HttpError(
          409,
          'CLOSED_TRANSACTION',
          'Transaksi sudah ditutup dan tidak dapat diubah.',
        )
      }
      if (!isPositiveQuantity(offer.offeredQuantity)) {
        throw new HttpError(409, 'INVALID_QUANTITY', 'Kuantitas offer tidak valid.')
      }
      if (offer.status === 'rejected' || offer.status === 'cancelled' || offer.status === 'failed') {
        throw new HttpError(409, 'INVALID_STATUS', 'Offer sudah ditolak atau dibatalkan.')
      }
      if (offer.status !== 'submitted' && offer.status !== 'pending_approval') {
        throw new HttpError(409, 'INVALID_STATUS', 'Offer sudah diproses.')
      }
      if (request.status !== 'open' && request.status !== 'partially_fulfilled') {
        throw new HttpError(409, 'REQUEST_NOT_OPEN', 'Permintaan sudah tidak menerima offer.')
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

async function rejectOffer(c: Context<AppEnv>) {
  const offerId = c.req.param('id')
  if (!offerId) return c.json({ error: { code: 'NOT_FOUND', message: 'Offer tidak ditemukan.' } }, 404)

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
      if (!initial[0]) throw new HttpError(404, 'NOT_FOUND', 'Offer tidak ditemukan.')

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
      if (!offer) throw new HttpError(404, 'NOT_FOUND', 'Offer tidak ditemukan.')

      const requestRows = await tx
        .select()
        .from(buyerRequests)
        .where(eq(buyerRequests.id, pool.buyerRequestId))
        .limit(1)
        .for('update')
      const request = requestRows[0]
      if (!request) throw new HttpError(404, 'NOT_FOUND', 'Permintaan tidak ditemukan.')

      if (request.buyerProfileId !== buyerProfile[0].id) {
        throw new HttpError(403, 'FORBIDDEN', 'Offer bukan milik permintaan buyer ini.')
      }
      if (pool.closedAt) {
        throw new HttpError(
          409,
          'CLOSED_TRANSACTION',
          'Transaksi sudah ditutup dan tidak dapat diubah.',
        )
      }
      if (offer.status === 'committed' || offer.status === 'received' || offer.status === 'harvesting' || offer.status === 'ready_for_pickup' || offer.status === 'partially_received') {
        throw new HttpError(409, 'INVALID_STATUS', 'Offer yang sudah dikonfirmasi tidak dapat ditolak.')
      }
      if (offer.status === 'rejected') {
        throw new HttpError(409, 'INVALID_STATUS', 'Offer sudah ditolak.')
      }
      if (offer.status === 'cancelled' || offer.status === 'failed') {
        throw new HttpError(409, 'INVALID_STATUS', 'Offer sudah tidak aktif.')
      }

      await tx
        .update(supplierOffers)
        .set({
          status: 'rejected',
          acceptedQuantity: null,
          committedQuantity: 0,
          rejectionReason: rejectionReason || null,
        })
        .where(and(eq(supplierOffers.id, offerId), eq(supplierOffers.status, offer.status)))

      return { ok: true, status: 'rejected' as const }
    })
    return c.json({ data: result })
  } catch (error) {
    return errorResponse(c, error)
  }
}

async function confirmCommitment(c: Context<AppEnv>) {
  const offerId = c.req.param('id')
  if (!offerId) return c.json({ error: { code: 'NOT_FOUND', message: 'Offer tidak ditemukan.' } }, 404)

  const profileRows = await db
    .select()
    .from(supplierProfiles)
    .where(eq(supplierProfiles.userId, c.get('user')!.id))
    .limit(1)
  if (!profileRows[0]) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil supplier tidak ditemukan.' } }, 404)
  }
  const supplierProfile = profileRows[0]

  try {
    const result = await db.transaction(async (tx) => {
      const initial = await tx
        .select({ poolId: supplierOffers.panenPoolId })
        .from(supplierOffers)
        .where(eq(supplierOffers.id, offerId))
        .limit(1)
      if (!initial[0]) throw new HttpError(404, 'NOT_FOUND', 'Offer tidak ditemukan.')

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
      if (!offer) throw new HttpError(404, 'NOT_FOUND', 'Offer tidak ditemukan.')

      if (offer.supplierProfileId !== supplierProfile.id) {
        throw new HttpError(403, 'FORBIDDEN', 'Offer bukan milik supplier ini.')
      }
      if (pool.closedAt) {
        throw new HttpError(
          409,
          'CLOSED_TRANSACTION',
          'Transaksi sudah ditutup dan tidak dapat diubah.',
        )
      }
      if (offer.status !== 'accepted') {
        throw new HttpError(409, 'INVALID_STATUS', 'Offer harus diterima Buyer terlebih dahulu.')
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

offerRoutes.post('/:id/accept', requireRole('buyer'), (c) => acceptOffer(c))

offerRoutes.post('/:id/reject', requireRole('buyer'), (c) => rejectOffer(c))

offerRoutes.post('/:id/confirm-commitment', requireRole('supplier'), (c) => confirmCommitment(c))
