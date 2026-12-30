// REST PanenPool: cari permintaan, ajukan kontribusi, lihat PanenProof, dan tutup pool.
import { Hono } from 'hono'
import type { Context } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { and, eq, inArray, like, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'
import { requireAuth, requireRole } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { db } from '../db/client.js'
import {
  buyerProfiles,
  buyerRequests,
  panenPools,
  regions,
  requestServiceAssignments,
  serviceBookings,
  serviceProviderProfiles,
  serviceRequests,
  supplierOffers,
  supplierProfiles,
} from '../db/schema.js'
import { getPanenProof } from '../repositories/panenProof.js'
import { committedDeliveryAddress } from '../repositories/deliveryAccess.js'
import { getPoolSummary } from '../repositories/poolSummary.js'
import { isPositiveQuantity, sumCommitted } from '../../shared/quantities.js'
import { closePoolSchema } from '../../shared/schemas.js'
import { ACTIVE_SERVICE_ASSIGNMENT_STATUSES } from '../../shared/status.js'
import { canClosePool } from '../../shared/workflow.js'
import { isIsoCalendarDate, utcDateString } from '../lib/date.js'
import { notImplemented } from './helpers.js'

// Error zod jadi satu pesan per field.
function poolValidationErrorBody(issues: readonly { path?: PropertyKey[]; message: string }[]) {
  const fields: Record<string, string> = {}
  for (const issue of issues) {
    const key = String(issue.path?.[0] ?? 'form')
    if (!fields[key]) fields[key] = issue.message
  }
  return { error: { code: 'VALIDATION_ERROR', message: 'Isian belum benar.', fields } }
}

// Alias regions untuk join tiga level wilayah.
const provinceRegion = alias(regions, 'province_region')
const regencyRegion = alias(regions, 'regency_region')
const districtRegion = alias(regions, 'district_region')

// Query param angka, nilai kosong atau ngawur dianggap tidak difilter.
function parseQuantityQuery(value: string | undefined): number | null {
  if (value === undefined || value.trim() === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
}

// Error domain, dilempar di dalam transaksi supaya otomatis rollback.
class PoolHttpError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

function respondPoolError(c: Context<AppEnv>, error: unknown) {
  if (error instanceof PoolHttpError) {
    return c.json({ error: { code: error.code, message: error.message } }, error.status)
  }
  throw error
}

/**
 * Template Fase 4–5 — PanenPool & PanenProof (baca).
 * TODO(P4.19–P4.24, P5.3–P5.10): agregasi tiga metrik dari offer & batch.
 */
export const poolRoutes = new Hono<AppEnv>()

// Semua route pool wajib login.
poolRoutes.use('*', requireAuth)

/** Pemasok ajukan kontribusi ke pool: validasi input, lalu cek kuota di dalam transaksi. */
async function submitOffer(c: Context<AppEnv>) {
  const poolId = c.req.param('id')
  if (!poolId) return c.json({ error: { code: 'NOT_FOUND', message: 'PanenPool tidak ditemukan.' } }, 404)
  const body = (await c.req.json().catch(() => null)) as {
    offeredQuantity?: number
    proposedPrice?: number
    availabilityDate?: string
    notes?: string
  } | null
  const offeredQuantity = Number(body?.offeredQuantity)
  if (!body || !isPositiveQuantity(offeredQuantity)) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Quantity penawaran tidak valid.' } }, 400)
  }
  const availabilityDate = body.availabilityDate
  if (availabilityDate && !isIsoCalendarDate(availabilityDate)) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Tanggal ketersediaan tidak valid.' } }, 400)
  }
  if (availabilityDate && availabilityDate < utcDateString()) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Tanggal ketersediaan tidak boleh lampau.' } }, 400)
  }
  const proposedPrice = Number(body.proposedPrice)
  if (!Number.isFinite(proposedPrice) || proposedPrice <= 0) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Harga per kg wajib diisi.' } }, 400)
  }

  const user = c.get('user')!
  const supplierProfileRows = await db
    .select()
    .from(supplierProfiles)
    .where(eq(supplierProfiles.userId, user.id))
    .limit(1)
  if (!supplierProfileRows[0]) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil supplier tidak ditemukan.' } }, 404)
  }

    // Lock pool, request, dan offers supaya dua pemasok tidak bisa overbooking bareng.
  try {
    const result = await db.transaction(async (tx) => {
      const poolRows = await tx
        .select()
        .from(panenPools)
        .where(eq(panenPools.id, poolId))
        .limit(1)
        .for('update')
      const pool = poolRows[0]
      if (!pool) throw new PoolHttpError(404, 'NOT_FOUND', 'PanenPool tidak ditemukan.')
      if (pool.closedAt) {
        throw new PoolHttpError(
          409,
          'CLOSED_TRANSACTION',
          'Transaksi sudah ditutup dan tidak dapat diubah.',
        )
      }
      if (!pool.intakeOpen || ['target_reached', 'intake_closed', 'completed', 'cancelled'].includes(pool.status)) {
        throw new PoolHttpError(409, 'POOL_CLOSED', 'PanenPool sudah tutup untuk penawaran.')
      }

      const requestRows = await tx
        .select()
        .from(buyerRequests)
        .where(eq(buyerRequests.id, pool.buyerRequestId))
        .limit(1)
        .for('update')
      const request = requestRows[0]
      if (!request) throw new PoolHttpError(404, 'NOT_FOUND', 'Permintaan tidak ditemukan.')
      if (request.deadline < utcDateString()) {
        throw new PoolHttpError(409, 'REQUEST_CLOSED', 'Tenggat permintaan sudah lewat.')
      }
      if (request.status !== 'open' && request.status !== 'partially_fulfilled') {
        throw new PoolHttpError(409, 'REQUEST_CLOSED', 'Permintaan sudah tidak menerima penawaran.')
      }
      if (request.minRequestQuantity && offeredQuantity < request.minRequestQuantity) {
        throw new PoolHttpError(
          400,
          'VALIDATION_ERROR',
          `Kontribusi minimal ${request.minRequestQuantity} ${request.unit}.`,
        )
      }

      const poolOffers = await tx
        .select()
        .from(supplierOffers)
        .where(eq(supplierOffers.panenPoolId, poolId))
        .for('update')
            // Sisa kuota dihitung dari yang committed saja, bukan yang baru ditawarkan.
      const committed = sumCommitted(
        poolOffers.map((offer) => ({
          offeredQuantity: offer.offeredQuantity,
          acceptedQuantity: offer.acceptedQuantity,
          committedQuantity: offer.committedQuantity,
          status: offer.status,
        })),
      )
      if (!Number.isFinite(committed) || committed < 0) {
        throw new PoolHttpError(409, 'INVALID_COMMITTED_STATE', 'Total komitmen pool tidak valid.')
      }
      const remaining = request.targetQuantity - committed
      if (remaining <= 0) {
        throw new PoolHttpError(409, 'REQUEST_FULFILLED', 'Kebutuhan request sudah terpenuhi.')
      }
      if (offeredQuantity > remaining) {
        throw new PoolHttpError(
          400,
          'VALIDATION_ERROR',
          `Kontribusi maksimal ${remaining} ${request.unit}.`,
        )
      }

      // Satu kontribusi per pemasok pada satu permintaan; yang sudah gugur boleh diajukan ulang.
      const own = poolOffers.find((offer) => offer.supplierProfileId === supplierProfileRows[0]!.id)
      if (own && !['rejected', 'cancelled', 'failed'].includes(own.status)) {
        throw new PoolHttpError(
          409,
          'ALREADY_SUBMITTED',
          'Anda sudah mengajukan kontribusi. Ubah jumlahnya di Kontribusi saya.',
        )
      }
      const values = {
        offeredQuantity,
        initialQuantity: offeredQuantity,
        proposedPrice,
        availabilityDate,
        notes: body.notes,
        status: 'submitted' as const,
      }
            // Offer lama yang gugur di-reset dan dipakai ulang (unique key pool + supplier).
      let id: string | null = own?.id ?? null
      if (own) {
        await tx
          .update(supplierOffers)
          .set({
            ...values,
            acceptedQuantity: null,
            committedQuantity: 0,
            rejectionReason: null,
            pendingQuantity: null,
            pendingPrice: null,
            changeDecision: null,
          })
          .where(eq(supplierOffers.id, own.id))
      } else {
        const inserted = await tx
          .insert(supplierOffers)
          .values({ panenPoolId: poolId, supplierProfileId: supplierProfileRows[0].id, ...values })
          .$returningId()
        id = inserted[0]?.id ?? null
      }
      return { id, remainingAfterOffer: remaining - offeredQuantity }
    })
    return c.json({ data: { ok: true, ...result } }, 201)
  } catch (error) {
    return respondPoolError(c, error)
  }
}

// Marketplace pemasok: permintaan yang masih buka, dengan filter wilayah dan kuantitas.
poolRoutes.get('/requests', requireRole('supplier'), async (c) => {
  const search = c.req.query('search')?.trim()
  const province = c.req.query('province')
  const regency = c.req.query('regency')
  const district = c.req.query('district')
  const minTarget = parseQuantityQuery(c.req.query('minQuantity'))
  const maxTarget = parseQuantityQuery(c.req.query('maxQuantity'))
  const minOffer = parseQuantityQuery(c.req.query('minOfferQuantity'))
  const maxOffer = parseQuantityQuery(c.req.query('maxOfferQuantity'))

  const conditions = [
    inArray(buyerRequests.status, ['open', 'partially_fulfilled']),
    eq(panenPools.intakeOpen, true),
  ]
  if (province) conditions.push(eq(buyerRequests.regionProvinceCode, province))
  if (regency) conditions.push(eq(buyerRequests.regionRegencyCode, regency))
  if (district) conditions.push(eq(buyerRequests.regionDistrictCode, district))
  if (search) conditions.push(like(buyerRequests.title, `%${search}%`))
  if (minTarget !== null) conditions.push(sql`${buyerRequests.targetQuantity} >= ${minTarget}`)
  if (maxTarget !== null) conditions.push(sql`${buyerRequests.targetQuantity} <= ${maxTarget}`)
  if (minOffer !== null) conditions.push(sql`${buyerRequests.minRequestQuantity} >= ${minOffer}`)
  if (maxOffer !== null) conditions.push(sql`${buyerRequests.minRequestQuantity} <= ${maxOffer}`)

  const rows = await db
    .select({
      id: buyerRequests.id,
      title: buyerRequests.title,
      targetQuantity: buyerRequests.targetQuantity,
      minRequestQuantity: buyerRequests.minRequestQuantity,
      unit: buyerRequests.unit,
      destination: buyerRequests.destination,
      deadline: buyerRequests.deadline,
      status: buyerRequests.status,
      provinceCode: buyerRequests.regionProvinceCode,
      regencyCode: buyerRequests.regionRegencyCode,
      districtCode: buyerRequests.regionDistrictCode,
      provinceName: provinceRegion.name,
      regencyName: regencyRegion.name,
      districtName: districtRegion.name,
      useServiceProvider: buyerRequests.useServiceProvider,
      poolId: panenPools.id,
      poolStatus: panenPools.status,
      intakeOpen: panenPools.intakeOpen,
      createdAt: buyerRequests.createdAt,
    })
    .from(buyerRequests)
    .innerJoin(panenPools, eq(panenPools.buyerRequestId, buyerRequests.id))
    .leftJoin(provinceRegion, eq(buyerRequests.regionProvinceCode, provinceRegion.code))
    .leftJoin(regencyRegion, eq(buyerRequests.regionRegencyCode, regencyRegion.code))
    .leftJoin(districtRegion, eq(buyerRequests.regionDistrictCode, districtRegion.code))
    .where(and(...conditions))
    .orderBy(buyerRequests.createdAt)
  return c.json({ data: rows })
})

// Daftar wilayah untuk dropdown filter.
poolRoutes.get('/regions', async (c) => {
  const rows = await db.select().from(regions)
  return c.json({ data: rows })
})

// Ringkasan pool berdasarkan ID permintaan.
poolRoutes.get('/requests/:id', async (c) => {
  const requestId = c.req.param('id')
  const poolRows = await db.select().from(panenPools).where(eq(panenPools.buyerRequestId, requestId)).limit(1)
  if (!poolRows[0]) return c.json({ error: { code: 'NOT_FOUND', message: 'PanenPool tidak ditemukan.' } }, 404)
  const summary = await getPoolSummary(poolRows[0].id)
  const user = c.get('user')!
  // Alamat penuh hanya untuk pemasok yang penawarannya sudah diterima pada pool ini.
  const deliveryAddress =
    user.role === 'supplier' ? await committedDeliveryAddress(user.id, poolRows[0].id) : null
  return c.json({ data: summary && { ...summary, deliveryAddress } })
})

// Ringkasan pool berdasarkan ID pool.
poolRoutes.get('/:id', async (c) => {
  const summary = await getPoolSummary(c.req.param('id'))
  if (!summary) return c.json({ error: { code: 'NOT_FOUND', message: 'PanenPool tidak ditemukan.' } }, 404)
  return c.json({ data: summary })
})

// Placeholder, belum diimplementasi.
poolRoutes.get('/:id/offers', (c) =>
  notImplemented(c, 'Fase 4', 'Daftar offer pool belum diambil dari database (P4.7).'),
)

poolRoutes.post('/:id/offers', requireRole('supplier'), (c) =>
  submitOffer(c),
)

/** Gate akses PanenProof: hanya pihak yang terlibat di pool (atau admin). */
async function canViewPoolProof(
  user: { id: string; role: string },
  poolId: string,
): Promise<boolean> {
  if (user.role === 'admin') return true
  const contextRows = await db
    .select({
      requestId: buyerRequests.id,
      buyerProfileId: buyerRequests.buyerProfileId,
    })
    .from(panenPools)
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .where(eq(panenPools.id, poolId))
    .limit(1)
  const context = contextRows[0]
  if (!context) return false

  if (user.role === 'buyer') {
    const profile = await db
      .select({ id: buyerProfiles.id })
      .from(buyerProfiles)
      .where(eq(buyerProfiles.userId, user.id))
      .limit(1)
    return profile[0]?.id === context.buyerProfileId
  }
  if (user.role === 'supplier') {
    const profile = await db
      .select({ id: supplierProfiles.id })
      .from(supplierProfiles)
      .where(eq(supplierProfiles.userId, user.id))
      .limit(1)
    if (!profile[0]) return false
    const offer = await db
      .select({ id: supplierOffers.id })
      .from(supplierOffers)
      .where(
        and(
          eq(supplierOffers.panenPoolId, poolId),
          eq(supplierOffers.supplierProfileId, profile[0].id),
        ),
      )
      .limit(1)
    return Boolean(offer[0])
  }
  if (user.role === 'service_provider') {
    const profile = await db
      .select({ id: serviceProviderProfiles.id })
      .from(serviceProviderProfiles)
      .where(eq(serviceProviderProfiles.userId, user.id))
      .limit(1)
    if (!profile[0]) return false
    const assignment = await db
      .select({ id: requestServiceAssignments.id })
      .from(requestServiceAssignments)
      .where(
        and(
          eq(requestServiceAssignments.buyerRequestId, context.requestId),
          eq(requestServiceAssignments.providerProfileId, profile[0].id),
          inArray(requestServiceAssignments.status, [...ACTIVE_SERVICE_ASSIGNMENT_STATUSES]),
        ),
      )
      .limit(1)
        // Mitra lolos kalau punya penugasan aktif atau pernah di-booking di pool ini.
    if (assignment[0]) return true
    const booking = await db
      .select({ id: serviceBookings.id })
      .from(serviceBookings)
      .where(
        and(
          eq(serviceBookings.panenPoolId, poolId),
          eq(serviceBookings.providerProfileId, profile[0].id),
        ),
      )
      .limit(1)
    return Boolean(booking[0])
  }
  return false
}

// Batch fisik milik pool.
poolRoutes.get('/:id/batches', async (c) => {
  const poolId = c.req.param('id')
  const proof = await getPanenProof(poolId)
  if (!proof) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'PanenPool tidak ditemukan.' } }, 404)
  }
  if (!(await canViewPoolProof(c.get('user')!, poolId))) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke batch pool ini.' } }, 403)
  }
  return c.json({ data: proof.batches })
})

// Laporan mutu lengkap pool.
poolRoutes.get('/:id/proof', async (c) => {
  const poolId = c.req.param('id')
  const proof = await getPanenProof(poolId)
  if (!proof) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'PanenProof tidak ditemukan.' } }, 404)
  }
  if (!(await canViewPoolProof(c.get('user')!, poolId))) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke PanenProof ini.' } }, 403)
  }
  return c.json({ data: proof })
})

// Tutup pool (completed/cancelled), hanya pembeli pemilik atau admin.
poolRoutes.post(
  '/:id/close',
  requireRole('buyer', 'admin'),
  zValidator('json', closePoolSchema, (result, c) => {
    if (!result.success) return c.json(poolValidationErrorBody(result.error.issues), 400)
  }),
  async (c) => {
    const poolId = c.req.param('id')
    const body = c.req.valid('json')
    const user = c.get('user')!

    const buyerProfileRows =
      user.role === 'buyer'
        ? await db
            .select({ id: buyerProfiles.id })
            .from(buyerProfiles)
            .where(eq(buyerProfiles.userId, user.id))
            .limit(1)
        : []
    const buyerProfile = buyerProfileRows[0]

    try {
      const result = await db.transaction(async (tx) => {
        const poolRows = await tx
          .select()
          .from(panenPools)
          .where(eq(panenPools.id, poolId))
          .limit(1)
          .for('update')
        const pool = poolRows[0]
        if (!pool) throw new PoolHttpError(404, 'NOT_FOUND', 'PanenPool tidak ditemukan.')

        const requestRows = await tx
          .select()
          .from(buyerRequests)
          .where(eq(buyerRequests.id, pool.buyerRequestId))
          .limit(1)
          .for('update')
        const request = requestRows[0]
        if (!request) throw new PoolHttpError(404, 'NOT_FOUND', 'Permintaan tidak ditemukan.')

        if (user.role === 'buyer') {
          if (!buyerProfile || request.buyerProfileId !== buyerProfile.id) {
            throw new PoolHttpError(403, 'FORBIDDEN', 'PanenPool ini bukan milik permintaan Anda.')
          }
        }

        if (pool.closedAt) {
          throw new PoolHttpError(
            409,
            'CLOSED_TRANSACTION',
            'Transaksi sudah ditutup dan tidak dapat diubah.',
          )
        }
        if (!canClosePool(pool.status)) {
          throw new PoolHttpError(
            409,
            'INVALID_STATUS',
            `PanenPool berstatus ${pool.status} tidak dapat ditutup.`,
          )
        }

        const closedAt = new Date()
        await tx
          .update(panenPools)
          .set({
            status: body.outcome,
            intakeOpen: false,
            closedAt,
          })
          .where(eq(panenPools.id, pool.id))
        await tx
          .update(buyerRequests)
          .set({ status: body.outcome === 'completed' ? 'closed' : 'cancelled' })
          .where(eq(buyerRequests.id, request.id))

                // Batal = efek domino: offer, service request, dan booking yang masih jalan ikut dibatalkan.
        if (body.outcome === 'cancelled') {
          const openOffers = await tx
            .select({ id: supplierOffers.id, status: supplierOffers.status })
            .from(supplierOffers)
            .where(eq(supplierOffers.panenPoolId, pool.id))
            .for('update')
          for (const offer of openOffers) {
            if (
              offer.status === 'submitted' ||
              offer.status === 'pending_approval' ||
              offer.status === 'accepted'
            ) {
              await tx
                .update(supplierOffers)
                .set({ status: 'cancelled', acceptedQuantity: null, committedQuantity: 0 })
                .where(eq(supplierOffers.id, offer.id))
            }
          }

          const activeRequests = await tx
            .select({ id: serviceRequests.id, status: serviceRequests.status })
            .from(serviceRequests)
            .where(eq(serviceRequests.panenPoolId, pool.id))
            .for('update')
          for (const serviceRequest of activeRequests) {
            if (['requested', 'quoted', 'accepted'].includes(serviceRequest.status)) {
              await tx
                .update(serviceRequests)
                .set({ status: 'cancelled' })
                .where(eq(serviceRequests.id, serviceRequest.id))
            }
          }

          const activeBookings = await tx
            .select({ id: serviceBookings.id, status: serviceBookings.status })
            .from(serviceBookings)
            .where(eq(serviceBookings.panenPoolId, pool.id))
            .for('update')
          for (const booking of activeBookings) {
            if (
              ['scheduled', 'in_progress', 'report_submitted', 'accepted_by_client'].includes(
                booking.status,
              )
            ) {
              await tx
                .update(serviceBookings)
                .set({ status: 'cancelled', closedAt })
                .where(eq(serviceBookings.id, booking.id))
            }
          }
        }

        return {
          id: pool.id,
          status: body.outcome,
          closedAt: closedAt.toISOString(),
        }
      })
      return c.json({ data: result })
    } catch (error) {
      return respondPoolError(c, error)
    }
  },
)

// Placeholder buka ulang pool.
poolRoutes.post('/:id/reopen', requireRole('buyer', 'admin'), (c) =>
  notImplemented(c, 'Fase 4', 'Buka kembali intake pool belum diaktifkan (PRD §11.3).'),
)
