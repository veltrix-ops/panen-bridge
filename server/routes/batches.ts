/** API batch pasokan: buat batch, catat penerimaan, dan input hasil inspeksi QC. */
import { Hono } from 'hono'
import type { Context } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { and, desc, eq, inArray, like } from 'drizzle-orm'
import { requireAuth, requireRole } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { db } from '../db/client.js'
import {
  buyerProfiles,
  buyerRequests,
  panenPools,
  qualityInspections,
  requestServiceAssignments,
  serviceBookings,
  serviceProviderProfiles,
  serviceRequests,
  supplierOffers,
  supplierProfiles,
  supplyBatches,
} from '../db/schema.js'
import {
  getBatchInspections,
  getSupplyBatchDetail,
  listSupplierBatches,
} from '../repositories/panenProof.js'
import {
  createBatchSchema,
  createInspectionSchema,
  updateBatchReceiptSchema,
} from '../../shared/schemas.js'
import {
  deriveBatchStatus,
  deriveInspectionResult,
  validateInspectionQuantities,
} from '../../shared/quantities.js'
import {
  ACTIVE_SERVICE_ASSIGNMENT_STATUSES,
  COMMITTED_OFFER_STATUSES,
} from '../../shared/status.js'

/** nama layanan yang memberi hak kirim hasil inspeksi */
const INSPECTION_SERVICE_TYPE = 'Quality Inspection'

/** error bisnis yang bisa dilempar dari dalam transaction */
class BatchHttpError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

/** error bisnis jadi JSON; sisanya lempar ke onError global */
function respondBatchError(c: Context<AppEnv>, error: unknown) {
  if (error instanceof BatchHttpError) {
    return c.json({ error: { code: error.code, message: error.message } }, error.status)
  }
  throw error
}

/** rapikan issue zod jadi satu pesan per field */
function validationErrorBody(issues: readonly { path?: PropertyKey[]; message: string }[]) {
  const fields: Record<string, string> = {}
  for (const issue of issues) {
    const key = String(issue.path?.[0] ?? 'form')
    if (!fields[key]) fields[key] = issue.message
  }
  return { error: { code: 'VALIDATION_ERROR', message: 'Isian belum benar.', fields } }
}

/** helper ambil profil sesuai role */
async function providerProfile(userId: string) {
  const rows = await db
    .select()
    .from(serviceProviderProfiles)
    .where(eq(serviceProviderProfiles.userId, userId))
    .limit(1)
  return rows[0] ?? null
}

async function buyerProfile(userId: string) {
  const rows = await db
    .select()
    .from(buyerProfiles)
    .where(eq(buyerProfiles.userId, userId))
    .limit(1)
  return rows[0] ?? null
}

async function supplierProfile(userId: string) {
  const rows = await db
    .select()
    .from(supplierProfiles)
    .where(eq(supplierProfiles.userId, userId))
    .limit(1)
  return rows[0] ?? null
}

/** pool beserta request induknya (pemilik dan standar mutu) */
async function poolRequestContext(poolId: string) {
  const rows = await db
    .select({
      poolId: panenPools.id,
      requestId: buyerRequests.id,
      buyerProfileId: buyerRequests.buyerProfileId,
      qualitySpecification: buyerRequests.qualitySpecification,
      qualitySpecificationSnapshot: buyerRequests.qualitySpecificationSnapshot,
    })
    .from(panenPools)
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .where(eq(panenPools.id, poolId))
    .limit(1)
  return rows[0] ?? null
}

/** Hak baca/kelola: penugasan aktif, booking di pool, atau pernah jadi inspektor. */
async function providerHasPoolAccess(providerProfileId: string, userId: string, poolId: string) {
  const context = await poolRequestContext(poolId)
  if (!context) return false
  const assignment = await db
    .select({ id: requestServiceAssignments.id })
    .from(requestServiceAssignments)
    .where(
      and(
        eq(requestServiceAssignments.buyerRequestId, context.requestId),
        eq(requestServiceAssignments.providerProfileId, providerProfileId),
        inArray(requestServiceAssignments.status, [...ACTIVE_SERVICE_ASSIGNMENT_STATUSES]),
      ),
    )
    .limit(1)
  if (assignment[0]) return true

  const booking = await db
    .select({ id: serviceBookings.id })
    .from(serviceBookings)
    .where(
      and(
        eq(serviceBookings.panenPoolId, poolId),
        eq(serviceBookings.providerProfileId, providerProfileId),
      ),
    )
    .limit(1)
  if (booking[0]) return true

  const inspected = await db
    .select({ id: qualityInspections.id })
    .from(qualityInspections)
    .where(eq(qualityInspections.inspectorUserId, userId))
    .limit(1)
  return Boolean(inspected[0])
}

/** Lebih ketat: hanya yang ditugaskan/di-booking khusus Quality Inspection. */
async function providerCanInspect(providerProfileId: string, poolId: string) {
  const context = await poolRequestContext(poolId)
  if (!context) return false

  const assignment = await db
    .select({ id: requestServiceAssignments.id })
    .from(requestServiceAssignments)
    .where(
      and(
        eq(requestServiceAssignments.buyerRequestId, context.requestId),
        eq(requestServiceAssignments.providerProfileId, providerProfileId),
        eq(requestServiceAssignments.serviceType, INSPECTION_SERVICE_TYPE),
        inArray(requestServiceAssignments.status, [...ACTIVE_SERVICE_ASSIGNMENT_STATUSES]),
      ),
    )
    .limit(1)
  if (assignment[0]) return true

  const booking = await db
    .select({ id: serviceBookings.id })
    .from(serviceBookings)
    .innerJoin(serviceRequests, eq(serviceBookings.serviceRequestId, serviceRequests.id))
    .where(
      and(
        eq(serviceBookings.panenPoolId, poolId),
        eq(serviceBookings.providerProfileId, providerProfileId),
        eq(serviceRequests.serviceType, INSPECTION_SERVICE_TYPE),
      ),
    )
    .limit(1)
  return Boolean(booking[0])
}

/** siapa boleh lihat batch: admin, supplier pemilik, buyer pemilik request, provider terkait */
async function canReadBatch(
  user: { id: string; role: string },
  batch: { id: string; supplierProfileId: string; panenPoolId: string },
) {
  if (user.role === 'admin') return true
  if (user.role === 'supplier') {
    const profile = await supplierProfile(user.id)
    return profile?.id === batch.supplierProfileId
  }
  if (user.role === 'buyer') {
    const profile = await buyerProfile(user.id)
    if (!profile) return false
    const context = await poolRequestContext(batch.panenPoolId)
    return context?.buyerProfileId === profile.id
  }
  if (user.role === 'service_provider') {
    const profile = await providerProfile(user.id)
    if (!profile) return false
    return providerHasPoolAccess(profile.id, user.id, batch.panenPoolId)
  }
  return false
}

/** string kosong atau tanggal ngaco jadi null */
function parseDate(value: string | undefined): Date | null {
  if (!value) return null
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

/**
 * Fase 5 — batch & inspeksi PanenProof.
 * Batch selalu terhubung ke offer, supplier, dan PanenPool; hasil QC dihitung
 * dari inspeksi terbaru yang tidak dibatalkan dan divalidasi terhadap received.
 */
export const batchRoutes = new Hono<AppEnv>()

batchRoutes.use('*', requireAuth)

/* daftar batch milik supplier yang login */
batchRoutes.get('/my', requireRole('supplier'), async (c) => {
  const profile = await supplierProfile(c.get('user')!.id)
  if (!profile) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil supplier tidak ditemukan.' } }, 404)
  }
  const data = await listSupplierBatches(profile.id)
  return c.json({ data })
})

/* detail batch (dengan cek akses) */
batchRoutes.get('/:id', async (c) => {
  const batchId = c.req.param('id')
  const detail = await getSupplyBatchDetail(batchId)
  if (!detail) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Batch tidak ditemukan.' } }, 404)
  }
  if (!(await canReadBatch(c.get('user')!, detail))) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke batch ini.' } }, 403)
  }
  return c.json({ data: detail })
})

/* provider bikin batch baru dari offer yang sudah committed */
batchRoutes.post(
  '/',
  requireRole('service_provider'),
  zValidator('json', createBatchSchema, (result, c) => {
    if (!result.success) return c.json(validationErrorBody(result.error.issues), 400)
  }),
  async (c) => {
    const body = c.req.valid('json')
    const user = c.get('user')!
    const profile = await providerProfile(user.id)
    if (!profile) {
      return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
    }

    const offerRows = await db
      .select()
      .from(supplierOffers)
      .where(eq(supplierOffers.id, body.supplierOfferId))
      .limit(1)
    const offer = offerRows[0]
    if (!offer) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Offer tidak ditemukan.' } }, 404)
    }
    if (!(COMMITTED_OFFER_STATUSES as readonly string[]).includes(offer.status)) {
      return c.json(
        { error: { code: 'INVALID_OFFER_STATUS', message: 'Batch hanya dapat dibuat untuk offer yang sudah berkomitmen.' } },
        409,
      )
    }
    if (!(await providerHasPoolAccess(profile.id, user.id, offer.panenPoolId))) {
      return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak ditugaskan pada request pool ini.' } }, 403)
    }

    try {
      /** transaction + row lock biar kode batch dan status offer gak balapan */
      const result = await db.transaction(async (tx) => {
        const lockedOffer = await tx
          .select()
          .from(supplierOffers)
          .where(eq(supplierOffers.id, offer.id))
          .limit(1)
          .for('update')
        if (!lockedOffer[0]) throw new BatchHttpError(404, 'NOT_FOUND', 'Offer tidak ditemukan.')

        const poolRows = await tx
          .select({ closedAt: panenPools.closedAt })
          .from(panenPools)
          .where(eq(panenPools.id, lockedOffer[0].panenPoolId))
          .limit(1)
        if (poolRows[0]?.closedAt) {
          throw new BatchHttpError(
            409,
            'CLOSED_TRANSACTION',
            'Transaksi sudah ditutup dan tidak dapat diubah.',
          )
        }

        let batchCode = body.batchCode?.trim()
        if (batchCode) {
          const existing = await tx
            .select({ id: supplyBatches.id })
            .from(supplyBatches)
            .where(eq(supplyBatches.batchCode, batchCode))
            .limit(1)
          if (existing[0]) {
            throw new BatchHttpError(409, 'DUPLICATE_BATCH_CODE', 'Kode batch sudah digunakan.')
          }
        /* kode otomatis PB-001, PB-002, dst. dari nomor terbesar */
        } else {
          const codes = await tx
            .select({ batchCode: supplyBatches.batchCode })
            .from(supplyBatches)
            .where(like(supplyBatches.batchCode, 'PB-%'))
          let max = 0
          for (const row of codes) {
            const match = /^PB-(\d+)$/.exec(row.batchCode)
            if (match) max = Math.max(max, Number(match[1]))
          }
          batchCode = `PB-${String(max + 1).padStart(3, '0')}`
        }

        const expectedQuantity =
          body.expectedQuantity ?? (lockedOffer[0].committedQuantity || lockedOffer[0].offeredQuantity)
        const inserted = await tx
          .insert(supplyBatches)
          .values({
            supplierOfferId: lockedOffer[0].id,
            panenPoolId: lockedOffer[0].panenPoolId,
            supplierProfileId: lockedOffer[0].supplierProfileId,
            batchCode,
            expectedQuantity,
            receivedQuantity: 0,
            status: 'expected',
          })
          .$returningId()
        return { id: inserted[0]?.id ?? null, code: batchCode }
      })
      const detail = result.id ? await getSupplyBatchDetail(result.id) : null
      return c.json({ data: detail ?? result }, 201)
    } catch (error) {
      return respondBatchError(c, error)
    }
  },
)

/* catat jumlah yang benar-benar diterima di lapangan */
batchRoutes.patch(
  '/:id/receipt',
  requireRole('service_provider'),
  zValidator('json', updateBatchReceiptSchema, (result, c) => {
    if (!result.success) return c.json(validationErrorBody(result.error.issues), 400)
  }),
  async (c) => {
    const batchId = c.req.param('id')
    const body = c.req.valid('json')
    const user = c.get('user')!
    const profile = await providerProfile(user.id)
    if (!profile) {
      return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
    }

    const existingRows = await db
      .select({
        id: supplyBatches.id,
        panenPoolId: supplyBatches.panenPoolId,
        supplierOfferId: supplyBatches.supplierOfferId,
        receivedAt: supplyBatches.receivedAt,
      })
      .from(supplyBatches)
      .where(eq(supplyBatches.id, batchId))
      .limit(1)
    const existing = existingRows[0]
    if (!existing) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Batch tidak ditemukan.' } }, 404)
    }
    if (!(await providerHasPoolAccess(profile.id, user.id, existing.panenPoolId))) {
      return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak ditugaskan pada request pool ini.' } }, 403)
    }

    const parsedReceivedAt = parseDate(body.receivedAt)
    if (body.receivedAt && !parsedReceivedAt) {
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Tanggal penerimaan tidak valid.' } }, 400)
    }

    try {
      const result = await db.transaction(async (tx) => {
        const batchRows = await tx
          .select()
          .from(supplyBatches)
          .where(eq(supplyBatches.id, batchId))
          .limit(1)
          .for('update')
        const batch = batchRows[0]
        if (!batch) throw new BatchHttpError(404, 'NOT_FOUND', 'Batch tidak ditemukan.')

        const poolRows = await tx
          .select({ closedAt: panenPools.closedAt })
          .from(panenPools)
          .where(eq(panenPools.id, batch.panenPoolId))
          .limit(1)
        if (poolRows[0]?.closedAt) {
          throw new BatchHttpError(
            409,
            'CLOSED_TRANSACTION',
            'Transaksi sudah ditutup dan tidak dapat diubah.',
          )
        }

        const inspectionRows = await tx
          .select({
            passedQuantity: qualityInspections.passedQuantity,
            rejectedQuantity: qualityInspections.rejectedQuantity,
            result: qualityInspections.result,
            status: qualityInspections.status,
            inspectionDate: qualityInspections.inspectionDate,
          })
          .from(qualityInspections)
          .where(eq(qualityInspections.supplyBatchId, batchId))
          .orderBy(desc(qualityInspections.inspectionDate), desc(qualityInspections.createdAt))
        const latest = inspectionRows.find((row) => row.status !== 'voided')

        /** received baru gak boleh bikin hasil inspeksi lama jadi mustahil */
        const check = validateInspectionQuantities({
          receivedQuantity: body.receivedQuantity,
          passedQuantity: latest?.passedQuantity ?? 0,
          rejectedQuantity: latest?.rejectedQuantity ?? 0,
        })
        if (!check.ok) {
          throw new BatchHttpError(
            400,
            'VALIDATION_ERROR',
            check.message ?? 'Received tidak boleh lebih kecil dari hasil inspeksi.',
          )
        }

        const nextStatus = latest
          ? deriveBatchStatus(latest.result, body.receivedQuantity)
          : body.receivedQuantity > 0
            ? 'inspection_pending'
            : 'expected'
        const receivedAt =
          parsedReceivedAt ?? batch.receivedAt ?? (body.receivedQuantity > 0 ? new Date() : null)

        await tx
          .update(supplyBatches)
          .set({
            receivedQuantity: body.receivedQuantity,
            receivedAt,
            location: body.location ?? batch.location,
            packagingCondition: body.packagingCondition ?? batch.packagingCondition,
            photos: body.photos ?? batch.photos ?? [],
            status: nextStatus,
          })
          .where(eq(supplyBatches.id, batchId))

        /** sinkronkan status offer: partially_received atau received */
        const offerRows = await tx
          .select()
          .from(supplierOffers)
          .where(eq(supplierOffers.id, batch.supplierOfferId))
          .limit(1)
          .for('update')
        const offer = offerRows[0]
        if (offer && (COMMITTED_OFFER_STATUSES as readonly string[]).includes(offer.status)) {
          const offerBatches = await tx
            .select({ receivedQuantity: supplyBatches.receivedQuantity })
            .from(supplyBatches)
            .where(eq(supplyBatches.supplierOfferId, offer.id))
          const totalReceived = offerBatches.reduce((total, row) => total + row.receivedQuantity, 0)
          if (offer.committedQuantity > 0) {
            const offerStatus = totalReceived >= offer.committedQuantity ? 'received' : 'partially_received'
            await tx.update(supplierOffers).set({ status: offerStatus }).where(eq(supplierOffers.id, offer.id))
          }
        }
        return { id: batchId, status: nextStatus }
      })
      const detail = await getSupplyBatchDetail(result.id)
      return c.json({ data: detail ?? result })
    } catch (error) {
      return respondBatchError(c, error)
    }
  },
)

/* riwayat inspeksi satu batch */
batchRoutes.get('/:id/inspections', async (c) => {
  const batchId = c.req.param('id')
  const detail = await getSupplyBatchDetail(batchId)
  if (!detail) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Batch tidak ditemukan.' } }, 404)
  }
  if (!(await canReadBatch(c.get('user')!, detail))) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke batch ini.' } }, 403)
  }
  const inspections = await getBatchInspections(batchId)
  return c.json({ data: inspections })
})

/* kirim hasil QC, sekaligus update status batch */
batchRoutes.post(
  '/:id/inspections',
  requireRole('service_provider'),
  zValidator('json', createInspectionSchema, (result, c) => {
    if (!result.success) return c.json(validationErrorBody(result.error.issues), 400)
  }),
  async (c) => {
    const batchId = c.req.param('id')
    const body = c.req.valid('json')
    const user = c.get('user')!
    const profile = await providerProfile(user.id)
    if (!profile) {
      return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
    }

    const existingRows = await db
      .select({
        id: supplyBatches.id,
        panenPoolId: supplyBatches.panenPoolId,
        receivedQuantity: supplyBatches.receivedQuantity,
      })
      .from(supplyBatches)
      .where(eq(supplyBatches.id, batchId))
      .limit(1)
    const existing = existingRows[0]
    if (!existing) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Batch tidak ditemukan.' } }, 404)
    }
    if (!(await providerCanInspect(profile.id, existing.panenPoolId))) {
      return c.json(
        { error: { code: 'FORBIDDEN', message: 'Hanya provider Quality Inspection yang ditugaskan pada request ini yang dapat mengirim hasil inspeksi.' } },
        403,
      )
    }

    const parsedInspectionDate = parseDate(body.inspectionDate)
    if (body.inspectionDate && !parsedInspectionDate) {
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Tanggal inspeksi tidak valid.' } }, 400)
    }

    try {
      const result = await db.transaction(async (tx) => {
        const batchRows = await tx
          .select()
          .from(supplyBatches)
          .where(eq(supplyBatches.id, batchId))
          .limit(1)
          .for('update')
        const batch = batchRows[0]
        if (!batch) throw new BatchHttpError(404, 'NOT_FOUND', 'Batch tidak ditemukan.')

        const poolRows = await tx
          .select({ closedAt: panenPools.closedAt })
          .from(panenPools)
          .where(eq(panenPools.id, batch.panenPoolId))
          .limit(1)
        if (poolRows[0]?.closedAt) {
          throw new BatchHttpError(
            409,
            'CLOSED_TRANSACTION',
            'Transaksi sudah ditutup dan tidak dapat diubah.',
          )
        }

        if (batch.receivedQuantity <= 0) {
          throw new BatchHttpError(400, 'VALIDATION_ERROR', 'Catat penerimaan batch sebelum inspeksi mutu.')
        }

        const check = validateInspectionQuantities({
          receivedQuantity: batch.receivedQuantity,
          passedQuantity: body.passedQuantity,
          rejectedQuantity: body.rejectedQuantity,
        })
        if (!check.ok) {
          throw new BatchHttpError(400, 'VALIDATION_ERROR', check.message ?? 'Kuantitas inspeksi tidak valid.')
        }
        const inspectionResult = deriveInspectionResult({
          receivedQuantity: batch.receivedQuantity,
          passedQuantity: body.passedQuantity,
          rejectedQuantity: body.rejectedQuantity,
        })
        if (!inspectionResult) {
          throw new BatchHttpError(400, 'VALIDATION_ERROR', 'Minimal satu kuantitas passed atau rejected harus lebih dari 0.')
        }

        const contextRows = await tx
          .select({
            qualitySpecification: buyerRequests.qualitySpecification,
            qualitySpecificationSnapshot: buyerRequests.qualitySpecificationSnapshot,
          })
          .from(panenPools)
          .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
          .where(eq(panenPools.id, batch.panenPoolId))
          .limit(1)
        const requestContext = contextRows[0]
        /** snapshot standar mutu disimpan biar hasil lama gak berubah kalau request diedit */
        const standardSnapshot =
          body.standardSnapshot ??
          requestContext?.qualitySpecificationSnapshot ??
          requestContext?.qualitySpecification ??
          null

        /** tautkan ke booking QC terbaru kalau ada */
        const bookingRows = await tx
          .select({ id: serviceBookings.id })
          .from(serviceBookings)
          .innerJoin(serviceRequests, eq(serviceBookings.serviceRequestId, serviceRequests.id))
          .where(
            and(
              eq(serviceBookings.panenPoolId, batch.panenPoolId),
              eq(serviceBookings.providerProfileId, profile.id),
              eq(serviceRequests.serviceType, INSPECTION_SERVICE_TYPE),
            ),
          )
          .orderBy(desc(serviceBookings.createdAt))
          .limit(1)
        const serviceBookingId = bookingRows[0]?.id ?? null

        const inserted = await tx
          .insert(qualityInspections)
          .values({
            supplyBatchId: batchId,
            serviceBookingId,
            inspectorUserId: user.id,
            inspectionDate: parsedInspectionDate ?? new Date(),
            standardSnapshot,
            passedQuantity: body.passedQuantity,
            rejectedQuantity: body.rejectedQuantity,
            result: inspectionResult,
            grade: body.grade,
            photos: body.photos ?? [],
            notes: body.notes?.trim() ? body.notes.trim() : null,
            status: 'submitted',
          })
          .$returningId()

        const nextStatus = deriveBatchStatus(inspectionResult, batch.receivedQuantity)
        await tx.update(supplyBatches).set({ status: nextStatus }).where(eq(supplyBatches.id, batchId))

        return {
          id: inserted[0]?.id ?? null,
          result: inspectionResult,
          batchStatus: nextStatus,
          passedQuantity: body.passedQuantity,
          rejectedQuantity: body.rejectedQuantity,
        }
      })
      return c.json({ data: result }, 201)
    } catch (error) {
      return respondBatchError(c, error)
    }
  },
)
