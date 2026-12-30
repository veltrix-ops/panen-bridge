// REST layanan: service request, quotation, dan accept/reject yang berujung booking.
import { Hono } from 'hono'
import type { Context } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { and, eq, inArray } from 'drizzle-orm'
import { requireAuth, requireRole } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { db } from '../db/client.js'
import {
  buyerProfiles,
  buyerRequests,
  panenPools,
  requestServiceAssignments,
  serviceBookings,
  serviceOfferings,
  serviceProviderProfiles,
  serviceQuotations,
  serviceRequests,
  users,
} from '../db/schema.js'
import {
  getServiceRequestContext,
  getServiceRequestDetail,
  isServiceRequestVisibleToProvider,
  listServiceRequests,
} from '../repositories/serviceRequests.js'
import { getBookingDetail } from '../repositories/bookings.js'
import { createQuotationSchema, createServiceRequestSchema } from '../../shared/schemas.js'
import { ACTIVE_SERVICE_ASSIGNMENT_STATUSES } from '../../shared/status.js'
import {
  canSubmitQuotationForStatus,
  QUOTABLE_REQUEST_STATUSES,
} from '../../shared/workflow.js'

// Error domain, dilempar di dalam transaksi supaya otomatis rollback.
class ServiceHttpError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

// Error domain jadi JSON, sisanya diteruskan.
function respondServiceError(c: Context<AppEnv>, error: unknown) {
  if (error instanceof ServiceHttpError) {
    return c.json({ error: { code: error.code, message: error.message } }, error.status)
  }
  throw error
}

// Error zod jadi satu pesan per field.
function validationErrorBody(issues: readonly { path?: PropertyKey[]; message: string }[]) {
  const fields: Record<string, string> = {}
  for (const issue of issues) {
    const key = String(issue.path?.[0] ?? 'form')
    if (!fields[key]) fields[key] = issue.message
  }
  return { error: { code: 'VALIDATION_ERROR', message: 'Isian belum benar.', fields } }
}

// Cek format sekaligus tanggalnya beneran ada (31 Februari ditolak).
function isValidDateString(value: string | undefined): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

// Lookup profil dari userId untuk cek kepemilikan.
async function currentBuyerProfile(userId: string) {
  const rows = await db
    .select()
    .from(buyerProfiles)
    .where(eq(buyerProfiles.userId, userId))
    .limit(1)
  return rows[0] ?? null
}

async function currentProviderProfile(userId: string) {
  const rows = await db
    .select()
    .from(serviceProviderProfiles)
    .where(eq(serviceProviderProfiles.userId, userId))
    .limit(1)
  return rows[0] ?? null
}

/**
 * Fase 6 — service request & quotation.
 * Request selalu terhubung ke PanenPool/RFQ; assignment provider opsional saat
 * request dibuat dan tidak pernah dibuat otomatis tanpa provider yang dipilih.
 */
export const serviceRequestRoutes = new Hono<AppEnv>()

// Semua route wajib login.
serviceRequestRoutes.use('*', requireAuth)

// List service request, di-scope sesuai peran.
serviceRequestRoutes.get('/', async (c) => {
  const user = c.get('user')!
  const status = c.req.query('status') || undefined
  const serviceType = c.req.query('serviceType') || undefined

  if (user.role === 'buyer') {
    const profile = await currentBuyerProfile(user.id)
    if (!profile) return c.json({ data: [] })
    const data = await listServiceRequests({
      buyerProfileId: profile.id,
      status,
      serviceType,
    })
    return c.json({ data })
  }

  if (user.role === 'service_provider') {
    const profile = await currentProviderProfile(user.id)
    if (!profile) {
      return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
    }
    const data = await listServiceRequests({
      providerProfileId: profile.id,
      status,
      serviceType,
    })
    return c.json({ data })
  }

  if (user.role === 'admin') {
    const data = await listServiceRequests({ status, serviceType })
    return c.json({ data })
  }

  return c.json({ error: { code: 'FORBIDDEN', message: 'Peran ini tidak memiliki akses ke daftar service request.' } }, 403)
})

// Pembeli bikin service request, provider boleh langsung dipilih.
serviceRequestRoutes.post(
  '/',
  requireRole('buyer'),
  zValidator('json', createServiceRequestSchema, (result, c) => {
    if (!result.success) return c.json(validationErrorBody(result.error.issues), 400)
  }),
  async (c) => {
    const body = c.req.valid('json')
    const user = c.get('user')!
    const profile = await currentBuyerProfile(user.id)
    if (!profile) {
      return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil buyer tidak ditemukan.' } }, 404)
    }
    if (!isValidDateString(body.requiredSchedule)) {
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Jadwal kebutuhan tidak valid.' } }, 400)
    }

    const poolRows = await db
      .select({
        poolId: panenPools.id,
        poolStatus: panenPools.status,
        closedAt: panenPools.closedAt,
        buyerRequestId: buyerRequests.id,
        buyerProfileId: buyerRequests.buyerProfileId,
        requiredServices: buyerRequests.requiredServices,
      })
      .from(panenPools)
      .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
      .where(eq(panenPools.id, body.panenPoolId))
      .limit(1)
    const pool = poolRows[0]
    if (!pool) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'PanenPool tidak ditemukan.' } }, 404)
    }
    if (pool.buyerProfileId !== profile.id) {
      return c.json({ error: { code: 'FORBIDDEN', message: 'PanenPool ini bukan milik permintaan Anda.' } }, 403)
    }
    if (pool.closedAt) {
      return c.json(
        { error: { code: 'CLOSED_TRANSACTION', message: 'Transaksi sudah ditutup dan tidak dapat diubah.' } },
        409,
      )
    }
    if (pool.poolStatus === 'cancelled') {
      return c.json({ error: { code: 'INVALID_STATUS', message: 'PanenPool sudah dibatalkan.' } }, 409)
    }

        // Provider yang dipilih harus aktif dan memang jual kategori jasa ini.
    if (body.providerProfileId) {
      const providerRows = await db
        .select({ id: serviceProviderProfiles.id })
        .from(serviceProviderProfiles)
        .innerJoin(users, eq(serviceProviderProfiles.userId, users.id))
        .innerJoin(serviceOfferings, eq(serviceOfferings.providerProfileId, serviceProviderProfiles.id))
        .where(
          and(
            eq(serviceProviderProfiles.id, body.providerProfileId),
            eq(users.role, 'service_provider'),
            eq(users.accountStatus, 'active'),
            eq(serviceOfferings.status, 'active'),
            eq(serviceOfferings.serviceType, body.serviceType),
          ),
        )
        .limit(1)
      if (!providerRows[0]) {
        return c.json(
          {
            error: {
              code: 'INVALID_PROVIDER',
              message: 'Provider tidak aktif atau tidak menawarkan kategori layanan ini.',
            },
          },
          400,
        )
      }
    }

    try {
            // Assignment, flag di RFQ, dan request dibuat dalam satu transaksi.
      const requestId = await db.transaction(async (tx) => {
        if (body.providerProfileId) {
          const existingRows = await tx
            .select()
            .from(requestServiceAssignments)
            .where(
              and(
                eq(requestServiceAssignments.buyerRequestId, pool.buyerRequestId),
                eq(requestServiceAssignments.serviceType, body.serviceType),
              ),
            )
            .limit(1)
            .for('update')
          const existing = existingRows[0]
          if (existing) {
            if (existing.providerProfileId !== body.providerProfileId) {
              throw new ServiceHttpError(
                409,
                'ASSIGNMENT_CONFLICT',
                'Kategori layanan ini sudah ditugaskan ke provider lain pada permintaan tersebut.',
              )
            }
            if (
              !(ACTIVE_SERVICE_ASSIGNMENT_STATUSES as readonly string[]).includes(
                existing.status,
              )
            ) {
              await tx
                .update(requestServiceAssignments)
                .set({ status: 'assigned' })
                .where(eq(requestServiceAssignments.id, existing.id))
            }
          } else {
            await tx.insert(requestServiceAssignments).values({
              buyerRequestId: pool.buyerRequestId,
              serviceType: body.serviceType,
              providerProfileId: body.providerProfileId,
              status: 'assigned',
            })
          }

          const requiredServices = Array.isArray(pool.requiredServices)
            ? pool.requiredServices
            : []
          await tx
            .update(buyerRequests)
            .set({
              useServiceProvider: true,
              requiredServices: requiredServices.includes(body.serviceType)
                ? requiredServices
                : [...requiredServices, body.serviceType],
            })
            .where(eq(buyerRequests.id, pool.buyerRequestId))
        }

        const existingRequestRows = await tx
          .select({ id: serviceRequests.id })
          .from(serviceRequests)
          .where(
            and(
              eq(serviceRequests.panenPoolId, pool.poolId),
              eq(serviceRequests.serviceType, body.serviceType),
            ),
          )
          .limit(1)
          .for('update')
        if (existingRequestRows[0]) {
          // Idempotent: permintaan untuk kategori ini sudah dibuat (otomatis saat RFQ).
          return existingRequestRows[0].id
        }

        const inserted = await tx
          .insert(serviceRequests)
          .values({
            panenPoolId: pool.poolId,
            buyerProfileId: profile.id,
            serviceType: body.serviceType,
            location: body.location,
            requiredSchedule: body.requiredSchedule,
            scope: body.scope,
            status: 'requested',
          })
          .$returningId()
        return inserted[0]?.id ?? null
      })

      const detail = requestId ? await getServiceRequestDetail(requestId) : null
      return c.json({ data: detail }, 201)
    } catch (error) {
      return respondServiceError(c, error)
    }
  },
)

// Detail request, mitra cuma lihat yang memang ditujukan ke dia.
serviceRequestRoutes.get('/:id', async (c) => {
  const id = c.req.param('id')
  const user = c.get('user')!

  const context = await getServiceRequestContext(id)
  if (!context) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Service request tidak ditemukan.' } }, 404)
  }

  if (user.role === 'buyer') {
    const profile = await currentBuyerProfile(user.id)
    if (!profile) {
      return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil buyer tidak ditemukan.' } }, 404)
    }
    if (context.buyerProfileId !== profile.id) {
      return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke service request ini.' } }, 403)
    }
    const detail = await getServiceRequestDetail(id)
    return c.json({ data: detail })
  }

  if (user.role === 'service_provider') {
    const profile = await currentProviderProfile(user.id)
    if (!profile) {
      return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
    }
    if (!(await isServiceRequestVisibleToProvider(id, profile.id))) {
      return c.json({ error: { code: 'FORBIDDEN', message: 'Service request ini tidak ditujukan ke layanan perusahaan Anda.' } }, 403)
    }
    const detail = await getServiceRequestDetail(id, { providerProfileId: profile.id })
    return c.json({ data: detail })
  }

  if (user.role === 'admin') {
    const detail = await getServiceRequestDetail(id)
    return c.json({ data: detail })
  }

  return c.json({ error: { code: 'FORBIDDEN', message: 'Peran ini tidak memiliki akses ke service request.' } }, 403)
})

// Mitra kirim penawaran harga.
serviceRequestRoutes.post(
  '/:id/quotations',
  requireRole('service_provider'),
  zValidator('json', createQuotationSchema, (result, c) => {
    if (!result.success) return c.json(validationErrorBody(result.error.issues), 400)
  }),
  async (c) => {
    const id = c.req.param('id')
    const body = c.req.valid('json')
    const user = c.get('user')!
    const profile = await currentProviderProfile(user.id)
    if (!profile) {
      return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
    }

    const context = await getServiceRequestContext(id)
    if (!context) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Service request tidak ditemukan.' } }, 404)
    }
    if (!(await isServiceRequestVisibleToProvider(id, profile.id))) {
      return c.json({ error: { code: 'FORBIDDEN', message: 'Service request ini tidak ditujukan ke layanan perusahaan Anda.' } }, 403)
    }
    if (!isValidDateString(body.proposedSchedule) || !isValidDateString(body.validUntil)) {
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Tanggal jadwal atau masa berlaku quotation tidak valid.' } }, 400)
    }
    if (body.validUntil < body.proposedSchedule) {
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Masa berlaku quotation tidak boleh sebelum jadwal usulan.' } }, 400)
    }

    try {
      await db.transaction(async (tx) => {
        const requestRows = await tx
          .select()
          .from(serviceRequests)
          .where(eq(serviceRequests.id, id))
          .limit(1)
          .for('update')
        const request = requestRows[0]
        if (!request) throw new ServiceHttpError(404, 'NOT_FOUND', 'Service request tidak ditemukan.')
        const poolRows = await tx
          .select({
            closedAt: panenPools.closedAt,
            buyerRequestId: panenPools.buyerRequestId,
          })
          .from(panenPools)
          .where(eq(panenPools.id, request.panenPoolId))
          .limit(1)
        if (poolRows[0]?.closedAt) {
          throw new ServiceHttpError(
            409,
            'CLOSED_TRANSACTION',
            'Transaksi sudah ditutup dan tidak dapat diubah.',
          )
        }
        if (!canSubmitQuotationForStatus(request.status)) {
          throw new ServiceHttpError(409, 'INVALID_STATUS', 'Service request ini sudah tidak menerima quotation.')
        }

                // Satu mitra cuma boleh punya satu quotation aktif per request.
        const existingRows = await tx
          .select({ id: serviceQuotations.id })
          .from(serviceQuotations)
          .where(
            and(
              eq(serviceQuotations.serviceRequestId, id),
              eq(serviceQuotations.providerProfileId, profile.id),
              inArray(serviceQuotations.status, ['submitted', 'accepted']),
            ),
          )
          .limit(1)
        if (existingRows[0]) {
          throw new ServiceHttpError(
            409,
            'DUPLICATE_QUOTATION',
            'Perusahaan Anda masih memiliki quotation aktif untuk request ini.',
          )
        }

        await tx.insert(serviceQuotations).values({
          serviceRequestId: id,
          providerProfileId: profile.id,
          price: body.price,
          currency: body.currency.toUpperCase(),
          costBreakdown: body.costBreakdown ?? null,
          scopeOfWork: body.scopeOfWork,
          proposedSchedule: body.proposedSchedule,
          validUntil: body.validUntil,
          notes: body.notes?.trim() ? body.notes.trim() : null,
          status: 'submitted',
        })

        if (request.status === 'requested') {
          await tx
            .update(serviceRequests)
            .set({ status: 'quoted' })
            .where(eq(serviceRequests.id, id))
        }

        // Mengirim quotation otomatis menandai penugasan sebagai diterima provider.
        if (poolRows[0]?.buyerRequestId) {
          await tx
            .update(requestServiceAssignments)
            .set({ status: 'accepted' })
            .where(
              and(
                eq(requestServiceAssignments.buyerRequestId, poolRows[0].buyerRequestId),
                eq(requestServiceAssignments.serviceType, request.serviceType),
                eq(requestServiceAssignments.providerProfileId, profile.id),
                eq(requestServiceAssignments.status, 'assigned'),
              ),
            )
        }
      })

      const detail = await getServiceRequestDetail(id, { providerProfileId: profile.id })
      return c.json({ data: detail }, 201)
    } catch (error) {
      return respondServiceError(c, error)
    }
  },
)

// Router terpisah untuk aksi pembeli atas quotation.
export const quotationRoutes = new Hono<AppEnv>()

quotationRoutes.use('*', requireAuth)

// Terima quotation: tolak pesaing, sinkronkan assignment, lalu bikin booking (atomik).
quotationRoutes.post('/:id/accept', requireRole('buyer'), async (c) => {
  const quotationId = c.req.param('id')
  const user = c.get('user')!
  const profile = await currentBuyerProfile(user.id)
  if (!profile) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil buyer tidak ditemukan.' } }, 404)
  }

  try {
    const result = await db.transaction(async (tx) => {
      const quotationRows = await tx
        .select()
        .from(serviceQuotations)
        .where(eq(serviceQuotations.id, quotationId))
        .limit(1)
        .for('update')
      const quotation = quotationRows[0]
      if (!quotation) throw new ServiceHttpError(404, 'NOT_FOUND', 'Quotation tidak ditemukan.')

      const requestRows = await tx
        .select()
        .from(serviceRequests)
        .where(eq(serviceRequests.id, quotation.serviceRequestId))
        .limit(1)
        .for('update')
      const request = requestRows[0]
      if (!request) throw new ServiceHttpError(404, 'NOT_FOUND', 'Service request tidak ditemukan.')
      if (request.buyerProfileId !== profile.id) {
        throw new ServiceHttpError(403, 'FORBIDDEN', 'Quotation ini bukan milik permintaan Anda.')
      }
      const poolClosedRows = await tx
        .select({ closedAt: panenPools.closedAt })
        .from(panenPools)
        .where(eq(panenPools.id, request.panenPoolId))
        .limit(1)
      if (poolClosedRows[0]?.closedAt) {
        throw new ServiceHttpError(
          409,
          'CLOSED_TRANSACTION',
          'Transaksi sudah ditutup dan tidak dapat diubah.',
        )
      }
      if (quotation.status !== 'submitted') {
        throw new ServiceHttpError(409, 'INVALID_STATUS', 'Quotation ini sudah tidak dapat diterima.')
      }
      if (!(QUOTABLE_REQUEST_STATUSES as readonly string[]).includes(request.status)) {
        throw new ServiceHttpError(409, 'INVALID_STATUS', 'Service request sudah tidak menerima quotation.')
      }

      const existingBooking = await tx
        .select({ id: serviceBookings.id })
        .from(serviceBookings)
        .where(eq(serviceBookings.serviceRequestId, request.id))
        .limit(1)
        .for('update')
      if (existingBooking[0]) {
        throw new ServiceHttpError(409, 'BOOKING_EXISTS', 'Service request ini sudah memiliki booking.')
      }

      await tx
        .update(serviceQuotations)
        .set({ status: 'accepted' })
        .where(eq(serviceQuotations.id, quotation.id))
      await tx
        .update(serviceQuotations)
        .set({ status: 'rejected' })
        .where(
          and(
            eq(serviceQuotations.serviceRequestId, request.id),
            eq(serviceQuotations.status, 'submitted'),
          ),
        )
      await tx
        .update(serviceRequests)
        .set({ status: 'accepted' })
        .where(eq(serviceRequests.id, request.id))

      const poolRows = await tx
        .select({ buyerRequestId: panenPools.buyerRequestId })
        .from(panenPools)
        .where(eq(panenPools.id, request.panenPoolId))
        .limit(1)
      if (poolRows[0]) {
        const buyerRequestId = poolRows[0].buyerRequestId
        const assignmentRows = await tx
          .select()
          .from(requestServiceAssignments)
          .where(
            and(
              eq(requestServiceAssignments.buyerRequestId, buyerRequestId),
              eq(requestServiceAssignments.serviceType, request.serviceType),
            ),
          )
          .limit(1)
          .for('update')
        const assignment = assignmentRows[0]
        if (!assignment) {
          await tx.insert(requestServiceAssignments).values({
            buyerRequestId,
            serviceType: request.serviceType,
            providerProfileId: quotation.providerProfileId,
            status: 'accepted',
          })
        } else if (
          assignment.providerProfileId !== quotation.providerProfileId ||
          assignment.status !== 'accepted'
        ) {
          await tx
            .update(requestServiceAssignments)
            .set({ providerProfileId: quotation.providerProfileId, status: 'accepted' })
            .where(eq(requestServiceAssignments.id, assignment.id))
        }

        const requestContextRows = await tx
          .select({ requiredServices: buyerRequests.requiredServices })
          .from(buyerRequests)
          .where(eq(buyerRequests.id, buyerRequestId))
          .limit(1)
        const requiredServices = Array.isArray(requestContextRows[0]?.requiredServices)
          ? (requestContextRows[0]?.requiredServices as string[])
          : []
        await tx
          .update(buyerRequests)
          .set({
            useServiceProvider: true,
            requiredServices: requiredServices.includes(request.serviceType)
              ? requiredServices
              : [...requiredServices, request.serviceType],
          })
          .where(eq(buyerRequests.id, buyerRequestId))
      }

      const inserted = await tx
        .insert(serviceBookings)
        .values({
          serviceRequestId: request.id,
          serviceQuotationId: quotation.id,
          providerProfileId: quotation.providerProfileId,
          buyerProfileId: request.buyerProfileId,
          panenPoolId: request.panenPoolId,
          schedule: quotation.proposedSchedule ?? request.requiredSchedule,
          status: 'scheduled',
          paymentStatus: null,
        })
        .$returningId()
      return inserted[0]?.id ?? null
    })

    const detail = result
      ? await getBookingDetail(result, { id: user.id, role: user.role })
      : null
    return c.json({ data: detail }, 201)
  } catch (error) {
    return respondServiceError(c, error)
  }
})

// Tolak satu quotation, request balik ke 'requested' kalau tidak ada penawaran tersisa.
quotationRoutes.post('/:id/reject', requireRole('buyer'), async (c) => {
  const quotationId = c.req.param('id')
  const user = c.get('user')!
  const profile = await currentBuyerProfile(user.id)
  if (!profile) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil buyer tidak ditemukan.' } }, 404)
  }

  try {
    const result = await db.transaction(async (tx) => {
      const quotationRows = await tx
        .select()
        .from(serviceQuotations)
        .where(eq(serviceQuotations.id, quotationId))
        .limit(1)
        .for('update')
      const quotation = quotationRows[0]
      if (!quotation) throw new ServiceHttpError(404, 'NOT_FOUND', 'Quotation tidak ditemukan.')

      const requestRows = await tx
        .select()
        .from(serviceRequests)
        .where(eq(serviceRequests.id, quotation.serviceRequestId))
        .limit(1)
        .for('update')
      const request = requestRows[0]
      if (!request) throw new ServiceHttpError(404, 'NOT_FOUND', 'Service request tidak ditemukan.')
      if (request.buyerProfileId !== profile.id) {
        throw new ServiceHttpError(403, 'FORBIDDEN', 'Quotation ini bukan milik permintaan Anda.')
      }
      const poolClosedRows = await tx
        .select({ closedAt: panenPools.closedAt })
        .from(panenPools)
        .where(eq(panenPools.id, request.panenPoolId))
        .limit(1)
      if (poolClosedRows[0]?.closedAt) {
        throw new ServiceHttpError(
          409,
          'CLOSED_TRANSACTION',
          'Transaksi sudah ditutup dan tidak dapat diubah.',
        )
      }
      if (quotation.status !== 'submitted') {
        throw new ServiceHttpError(409, 'INVALID_STATUS', 'Quotation ini sudah tidak dapat ditolak.')
      }
      if (!(QUOTABLE_REQUEST_STATUSES as readonly string[]).includes(request.status)) {
        throw new ServiceHttpError(409, 'INVALID_STATUS', 'Service request sudah tidak menerima quotation.')
      }

      await tx
        .update(serviceQuotations)
        .set({ status: 'rejected' })
        .where(eq(serviceQuotations.id, quotation.id))

      const remaining = await tx
        .select({ id: serviceQuotations.id })
        .from(serviceQuotations)
        .where(
          and(
            eq(serviceQuotations.serviceRequestId, request.id),
            eq(serviceQuotations.status, 'submitted'),
          ),
        )
      const nextRequestStatus = remaining.length > 0 ? 'quoted' : 'requested'
      await tx
        .update(serviceRequests)
        .set({ status: nextRequestStatus })
        .where(eq(serviceRequests.id, request.id))

      return {
        id: quotation.id,
        status: 'rejected' as const,
        requestStatus: nextRequestStatus,
      }
    })
    return c.json({ data: result })
  } catch (error) {
    return respondServiceError(c, error)
  }
})
