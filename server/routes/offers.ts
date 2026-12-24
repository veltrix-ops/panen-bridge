import { Hono } from 'hono'
import { and, eq } from 'drizzle-orm'
import type { Context } from 'hono'
import { requireAuth, requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { db } from '../db/client'
import { buyerProfiles, buyerRequests, panenPools, supplierOffers, supplierProfiles } from '../db/schema'

/**
 * Template Fase 4 — keputusan buyer atas offer dan konfirmasi supplier.
 * TODO(P4.8–P4.10, P4.18–P4.23): transaksi + row lock untuk mencegah komitmen ganda.
 */
export const offerRoutes = new Hono<AppEnv>()

offerRoutes.use('*', requireAuth)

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
      availabilityDate: supplierOffers.availabilityDate,
      poolId: supplierOffers.panenPoolId,
      title: buyerRequests.title,
      unit: buyerRequests.unit,
    })
    .from(supplierOffers)
    .innerJoin(panenPools, eq(supplierOffers.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .where(eq(supplierOffers.supplierProfileId, profile[0].id))
  return c.json({ data: rows })
})

async function getOwnedOffer(offerId: string) {
  const rows = await db
    .select({
      offer: supplierOffers,
      pool: panenPools,
      request: buyerRequests,
      buyerProfileId: buyerProfiles.id,
    })
    .from(supplierOffers)
    .innerJoin(panenPools, eq(supplierOffers.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .innerJoin(buyerProfiles, eq(buyerRequests.buyerProfileId, buyerProfiles.id))
    .where(eq(supplierOffers.id, offerId))
    .limit(1)
  return rows[0] ?? null
}

async function acceptOffer(c: Context<AppEnv>) {
  const offerId = c.req.param('id')
  if (!offerId) return c.json({ error: { code: 'NOT_FOUND', message: 'Offer tidak ditemukan.' } }, 404)
  const owned = await getOwnedOffer(offerId)
  if (!owned) return c.json({ error: { code: 'NOT_FOUND', message: 'Offer tidak ditemukan.' } }, 404)
  const buyerProfile = await db.select().from(buyerProfiles).where(eq(buyerProfiles.userId, c.get('user')!.id)).limit(1)
  if (!buyerProfile[0] || owned.buyerProfileId !== buyerProfile[0].id) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Offer bukan milik permintaan buyer ini.' } }, 403)
  }
  if (owned.offer.status === 'rejected' || owned.offer.status === 'cancelled') {
    return c.json({ error: { code: 'INVALID_STATUS', message: 'Offer sudah ditolak atau dibatalkan.' } }, 409)
  }
  if (owned.offer.status !== 'submitted' && owned.offer.status !== 'pending_approval') {
    return c.json({ error: { code: 'INVALID_STATUS', message: 'Offer sudah diproses.' } }, 409)
  }
  await db.update(supplierOffers).set({
    status: 'accepted',
    acceptedQuantity: owned.offer.offeredQuantity,
  }).where(eq(supplierOffers.id, offerId))
  return c.json({ data: { ok: true } })
}

async function rejectOffer(c: Context<AppEnv>) {
  const offerId = c.req.param('id')
  if (!offerId) return c.json({ error: { code: 'NOT_FOUND', message: 'Offer tidak ditemukan.' } }, 404)
  const owned = await getOwnedOffer(offerId)
  if (!owned) return c.json({ error: { code: 'NOT_FOUND', message: 'Offer tidak ditemukan.' } }, 404)
  const buyerProfile = await db.select().from(buyerProfiles).where(eq(buyerProfiles.userId, c.get('user')!.id)).limit(1)
  if (!buyerProfile[0] || owned.buyerProfileId !== buyerProfile[0].id) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Offer bukan milik permintaan buyer ini.' } }, 403)
  }
  if (owned.offer.status === 'committed' || owned.offer.status === 'received') {
    return c.json({ error: { code: 'INVALID_STATUS', message: 'Offer yang sudah dikonfirmasi tidak dapat ditolak.' } }, 409)
  }
  await db.update(supplierOffers).set({ status: 'rejected', acceptedQuantity: null }).where(eq(supplierOffers.id, offerId))
  return c.json({ data: { ok: true } })
}

async function confirmCommitment(c: Context<AppEnv>) {
  const offerId = c.req.param('id')
  if (!offerId) return c.json({ error: { code: 'NOT_FOUND', message: 'Offer tidak ditemukan.' } }, 404)
  const offerRows = await db
    .select({ offer: supplierOffers, pool: panenPools, request: buyerRequests })
    .from(supplierOffers)
    .innerJoin(panenPools, eq(supplierOffers.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .where(eq(supplierOffers.id, offerId))
    .limit(1)
  const row = offerRows[0]
  if (!row) return c.json({ error: { code: 'NOT_FOUND', message: 'Offer tidak ditemukan.' } }, 404)
  const profile = await db.select().from(supplierProfiles).where(eq(supplierProfiles.userId, c.get('user')!.id)).limit(1)
  if (!profile[0] || row.offer.supplierProfileId !== profile[0].id) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Offer bukan milik supplier ini.' } }, 403)
  }
  if (row.offer.status !== 'accepted') {
    return c.json({ error: { code: 'INVALID_STATUS', message: 'Offer harus diterima Buyer terlebih dahulu.' } }, 409)
  }

  try {
    await db.transaction(async (tx) => {
      const offers = await tx.select().from(supplierOffers).where(eq(supplierOffers.panenPoolId, row.offer.panenPoolId))
      const committed = offers
        .filter((offer) => offer.status === 'committed')
        .reduce((total, offer) => total + offer.committedQuantity, 0)
      const quantity = row.offer.acceptedQuantity ?? row.offer.offeredQuantity
      if (committed + quantity > row.request.targetQuantity) {
        throw new Error('TARGET_EXCEEDED')
      }
      await tx.update(supplierOffers).set({
        status: 'committed',
        committedQuantity: quantity,
      }).where(and(eq(supplierOffers.id, offerId), eq(supplierOffers.status, 'accepted')))
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'TARGET_EXCEEDED') {
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Konfirmasi akan melebihi target request.' } }, 400)
    }
    throw error
  }
  return c.json({ data: { ok: true } })
}

offerRoutes.post('/:id/accept', requireRole('buyer'), (c) =>
  acceptOffer(c),
)

offerRoutes.post('/:id/reject', requireRole('buyer'), (c) =>
  rejectOffer(c),
)

offerRoutes.post('/:id/confirm-commitment', requireRole('supplier'), (c) =>
  confirmCommitment(c),
)
