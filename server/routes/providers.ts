/** API direktori provider dan penugasan layanan (accept/reject). */
import { Hono } from 'hono'
import { and, eq, inArray } from 'drizzle-orm'
import { requireAuth, requireRole } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { db } from '../db/client.js'
import {
  panenPools,
  requestServiceAssignments,
  serviceBookings,
  serviceProviderProfiles,
  serviceQuotations,
  serviceRequests,
} from '../db/schema.js'
import {
  getProviderAssignmentDetail,
  getProviderDetail,
  getProviderOfferings,
  listProviderAssignments,
  listProviderDirectory,
} from '../repositories/providers.js'

/**
 * Fase 6 — direktori, detail provider, dan penugasan layanan Provider.
 * Penugasan hanya dapat diakses oleh pemilik profil provider yang bersangkutan.
 */
export const providerRoutes = new Hono<AppEnv>()

providerRoutes.use('*', requireAuth)

/* Profil provider milik user yang login. */
async function currentProviderProfile(userId: string) {
  const rows = await db
    .select()
    .from(serviceProviderProfiles)
    .where(eq(serviceProviderProfiles.userId, userId))
    .limit(1)
  return rows[0] ?? null
}

/* Bedain "nggak ada" (404) dan "punya orang lain" (403). */
async function findOwnAssignment(providerProfileId: string, assignmentId: string) {
  const rows = await db
    .select({
      id: requestServiceAssignments.id,
      buyerRequestId: requestServiceAssignments.buyerRequestId,
      serviceType: requestServiceAssignments.serviceType,
      status: requestServiceAssignments.status,
      providerProfileId: requestServiceAssignments.providerProfileId,
    })
    .from(requestServiceAssignments)
    .where(eq(requestServiceAssignments.id, assignmentId))
    .limit(1)
  const assignment = rows[0]
  if (!assignment) return { assignment: null, forbidden: false } as const
  if (assignment.providerProfileId !== providerProfileId) {
    return { assignment, forbidden: true } as const
  }
  return { assignment, forbidden: false } as const
}

/* Terima penugasan, idempotent kalau sudah accepted. */
providerRoutes.post('/assignments/:id/accept', requireRole('service_provider'), async (c) => {
  const user = c.get('user')!
  const profile = await currentProviderProfile(user.id)
  if (!profile) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
  }
  const { assignment, forbidden } = await findOwnAssignment(profile.id, c.req.param('id'))
  if (!assignment) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Penugasan layanan tidak ditemukan.' } }, 404)
  }
  if (forbidden) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke penugasan layanan ini.' } }, 403)
  }
  if (assignment.status === 'rejected' || assignment.status === 'cancelled') {
    return c.json(
      { error: { code: 'INVALID_STATUS', message: 'Penugasan ini sudah tidak dapat diterima.' } },
      409,
    )
  }
  if (assignment.status === 'assigned') {
    await db
      .update(requestServiceAssignments)
      .set({ status: 'accepted' })
      .where(eq(requestServiceAssignments.id, assignment.id))
  }
  const detail = await getProviderAssignmentDetail(profile.id, assignment.id)
  return c.json({ data: detail })
})

/* Tolak penugasan, cuma bisa selagi status masih assigned. */
providerRoutes.post('/assignments/:id/reject', requireRole('service_provider'), async (c) => {
  const user = c.get('user')!
  const profile = await currentProviderProfile(user.id)
  if (!profile) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
  }
  const { assignment, forbidden } = await findOwnAssignment(profile.id, c.req.param('id'))
  if (!assignment) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Penugasan layanan tidak ditemukan.' } }, 404)
  }
  if (forbidden) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke penugasan layanan ini.' } }, 403)
  }
  if (assignment.status !== 'assigned') {
    return c.json(
      {
        error: {
          code: 'INVALID_STATUS',
          message:
            'Penugasan ini sudah direspon. Hanya penugasan baru yang dapat ditolak dari halaman penugasan.',
        },
      },
      409,
    )
  }

  /* Cari service request terkait lewat pool dan tipe layanan. */
  const poolRows = await db
    .select({ id: panenPools.id })
    .from(panenPools)
    .where(eq(panenPools.buyerRequestId, assignment.buyerRequestId))
    .limit(1)
  const poolId = poolRows[0]?.id
  const serviceRequestRows = poolId
    ? await db
        .select({ id: serviceRequests.id, status: serviceRequests.status })
        .from(serviceRequests)
        .where(
          and(
            eq(serviceRequests.panenPoolId, poolId),
            eq(serviceRequests.serviceType, assignment.serviceType),
          ),
        )
    : []
  const serviceRequestIds = serviceRequestRows.map((row) => row.id)
  /* Nggak boleh reject kalau sudah ada quotation aktif atau booking. */
  if (serviceRequestIds.length > 0) {
    const activeQuotations = await db
      .select({ id: serviceQuotations.id })
      .from(serviceQuotations)
      .where(
        and(
          inArray(serviceQuotations.serviceRequestId, serviceRequestIds),
          eq(serviceQuotations.providerProfileId, profile.id),
          inArray(serviceQuotations.status, ['submitted', 'accepted']),
        ),
      )
      .limit(1)
    if (activeQuotations[0]) {
      return c.json(
        {
          error: {
            code: 'ACTIVE_QUOTATION',
            message: 'Perusahaan Anda sudah memiliki quotation aktif untuk penugasan ini.',
          },
        },
        409,
      )
    }
    const existingBooking = await db
      .select({ id: serviceBookings.id })
      .from(serviceBookings)
      .where(
        and(
          inArray(serviceBookings.serviceRequestId, serviceRequestIds),
          eq(serviceBookings.providerProfileId, profile.id),
        ),
      )
      .limit(1)
    if (existingBooking[0]) {
      return c.json(
        {
          error: {
            code: 'BOOKING_EXISTS',
            message: 'Booking layanan sudah terbentuk untuk penugasan ini.',
          },
        },
        409,
      )
    }
  }

  /* Reject assignment sekaligus decline service request yang masih terbuka. */
  await db.transaction(async (tx) => {
    await tx
      .update(requestServiceAssignments)
      .set({ status: 'rejected' })
      .where(eq(requestServiceAssignments.id, assignment.id))
    for (const row of serviceRequestRows) {
      if (row.status === 'requested' || row.status === 'quoted') {
        await tx
          .update(serviceRequests)
          .set({ status: 'declined' })
          .where(eq(serviceRequests.id, row.id))
      }
    }
  })

  const detail = await getProviderAssignmentDetail(profile.id, assignment.id)
  return c.json({ data: detail })
})

/* Daftar penugasan milik sendiri. */
providerRoutes.get('/assignments', requireRole('service_provider'), async (c) => {
  const profile = await currentProviderProfile(c.get('user')!.id)
  if (!profile) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
  }
  const data = await listProviderAssignments(profile.id)
  return c.json({ data })
})

/* Detail penugasan, cek ownership dulu. */
providerRoutes.get('/assignments/:id', requireRole('service_provider'), async (c) => {
  const user = c.get('user')!
  const profile = await currentProviderProfile(user.id)
  if (!profile) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
  }
  const assignmentId = c.req.param('id')
  const existing = await db
    .select({ providerProfileId: requestServiceAssignments.providerProfileId })
    .from(requestServiceAssignments)
    .where(eq(requestServiceAssignments.id, assignmentId))
    .limit(1)
  if (!existing[0]) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Penugasan layanan tidak ditemukan.' } }, 404)
  }
  if (existing[0].providerProfileId !== profile.id) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke penugasan layanan ini.' } }, 403)
  }
  const detail = await getProviderAssignmentDetail(profile.id, assignmentId)
  if (!detail) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Penugasan layanan tidak ditemukan.' } }, 404)
  }
  return c.json({ data: detail })
})

/* Direktori provider dengan filter. */
providerRoutes.get('/', async (c) => {
  const result = await listProviderDirectory({
    serviceType: c.req.query('serviceType'),
    area: c.req.query('area'),
    q: c.req.query('q'),
  })
  return c.json({ data: result.items, meta: result.meta })
})

/* Detail publik provider, visibilitas data tergantung viewer. */
providerRoutes.get('/:id', async (c) => {
  const user = c.get('user')!
  const detail = await getProviderDetail(c.req.param('id'), { id: user.id, role: user.role })
  if (!detail) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Provider tidak ditemukan.' } }, 404)
  }
  return c.json({ data: detail })
})

/* Daftar layanan yang ditawarkan provider. */
providerRoutes.get('/:id/offerings', async (c) => {
  const offerings = await getProviderOfferings(c.req.param('id'))
  if (!offerings) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Provider tidak ditemukan.' } }, 404)
  }
  return c.json({ data: offerings })
})
