// REST booking layanan: list, detail, ubah status, dan kirim laporan.
import { Hono } from 'hono'
import type { Context } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { eq } from 'drizzle-orm'
import { requireAuth, requireRole } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { db } from '../db/client.js'
import {
  buyerProfiles,
  serviceBookings,
  serviceProviderProfiles,
  serviceReports,
} from '../db/schema.js'
import {
  getBookingDetail,
  listBookingSummaries,
} from '../repositories/bookings.js'
import { createServiceReportSchema, updateBookingStatusSchema } from '../../shared/schemas.js'
import {
  canProviderUpdateBookingStatus,
  canSubmitReportForStatus,
  isTerminalBookingStatus,
} from '../../shared/workflow.js'

// Error domain yang dilempar dari dalam transaksi supaya rollback sekaligus bawa status HTTP.
class BookingHttpError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

// Error domain jadi JSON rapi, sisanya diteruskan ke error handler global.
function respondBookingError(c: Context<AppEnv>, error: unknown) {
  if (error instanceof BookingHttpError) {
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

// Lookup profil dari userId, dipakai untuk cek kepemilikan.
async function currentProviderProfile(userId: string) {
  const rows = await db
    .select()
    .from(serviceProviderProfiles)
    .where(eq(serviceProviderProfiles.userId, userId))
    .limit(1)
  return rows[0] ?? null
}

async function currentBuyerProfile(userId: string) {
  const rows = await db
    .select()
    .from(buyerProfiles)
    .where(eq(buyerProfiles.userId, userId))
    .limit(1)
  return rows[0] ?? null
}

/**
 * Fase 6 — booking & laporan layanan.
 * Status booking mengikuti shared/workflow.ts dan laporan wajib ada sebelum
 * booking ditandai report_submitted.
 */
export const bookingRoutes = new Hono<AppEnv>()

// Semua route di bawah wajib login.
bookingRoutes.use('*', requireAuth)

// List booking, di-scope sesuai peran.
bookingRoutes.get('/', async (c) => {
  const user = c.get('user')!
  const status = c.req.query('status') || undefined

  if (user.role === 'buyer') {
    const profile = await currentBuyerProfile(user.id)
    if (!profile) return c.json({ data: [] })
    const data = await listBookingSummaries({ buyerProfileId: profile.id, status })
    return c.json({ data })
  }

  if (user.role === 'service_provider') {
    const profile = await currentProviderProfile(user.id)
    if (!profile) {
      return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
    }
    const data = await listBookingSummaries({ providerProfileId: profile.id, status })
    return c.json({ data })
  }

  if (user.role === 'admin') {
    const data = await listBookingSummaries({ status })
    return c.json({ data })
  }

  return c.json({ error: { code: 'FORBIDDEN', message: 'Peran ini tidak memiliki akses ke daftar booking.' } }, 403)
})

// Detail booking, cuma pihak terkait (atau admin) yang boleh buka.
bookingRoutes.get('/:id', async (c) => {
  const id = c.req.param('id')
  const user = c.get('user')!
  const detail = await getBookingDetail(id, { id: user.id, role: user.role })
  if (!detail) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Booking tidak ditemukan.' } }, 404)
  }

  if (user.role === 'admin') return c.json({ data: detail })

  if (user.role === 'buyer') {
    const profile = await currentBuyerProfile(user.id)
    if (!profile || detail.buyerProfileId !== profile.id) {
      return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke booking ini.' } }, 403)
    }
    return c.json({ data: detail })
  }

  if (user.role === 'service_provider') {
    const profile = await currentProviderProfile(user.id)
    if (!profile || detail.providerProfileId !== profile.id) {
      return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke booking ini.' } }, 403)
    }
    return c.json({ data: detail })
  }

  return c.json({ error: { code: 'FORBIDDEN', message: 'Peran ini tidak memiliki akses ke booking.' } }, 403)
})

// Mitra update status booking.
bookingRoutes.patch(
  '/:id/status',
  requireRole('service_provider'),
  zValidator('json', updateBookingStatusSchema, (result, c) => {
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

    try {
            // Row di-lock (for update) biar tidak balapan antar request.
      await db.transaction(async (tx) => {
        const rows = await tx
          .select()
          .from(serviceBookings)
          .where(eq(serviceBookings.id, id))
          .limit(1)
          .for('update')
        const booking = rows[0]
        if (!booking) throw new BookingHttpError(404, 'NOT_FOUND', 'Booking tidak ditemukan.')
        if (booking.providerProfileId !== profile.id) {
          throw new BookingHttpError(403, 'FORBIDDEN', 'Booking ini bukan milik perusahaan Anda.')
        }
        if (booking.closedAt) {
          throw new BookingHttpError(
            409,
            'CLOSED_TRANSACTION',
            'Transaksi sudah ditutup dan tidak dapat diubah.',
          )
        }
        if (!canProviderUpdateBookingStatus(booking.status, body.status)) {
          throw new BookingHttpError(
            409,
            'INVALID_TRANSITION',
            `Status booking tidak dapat diubah dari ${booking.status} ke ${body.status}.`,
          )
        }
        if (body.status === 'report_submitted') {
          const reports = await tx
            .select({ id: serviceReports.id })
            .from(serviceReports)
            .where(eq(serviceReports.serviceBookingId, id))
            .limit(1)
          if (!reports[0]) {
            throw new BookingHttpError(
              409,
              'REPORT_REQUIRED',
              'Kirim laporan layanan terlebih dahulu sebelum menandai laporan dikirim.',
            )
          }
        }
        await tx
          .update(serviceBookings)
          .set({
            status: body.status,
                        // Status final sekalian stempel closedAt, setelah itu terkunci.
            ...(isTerminalBookingStatus(body.status) ? { closedAt: new Date() } : {}),
          })
          .where(eq(serviceBookings.id, id))
      })

      const detail = await getBookingDetail(id, { id: user.id, role: user.role })
      return c.json({ data: detail })
    } catch (error) {
      return respondBookingError(c, error)
    }
  },
)

// Mitra kirim laporan, status otomatis jadi report_submitted.
bookingRoutes.post(
  '/:id/reports',
  requireRole('service_provider'),
  zValidator('json', createServiceReportSchema, (result, c) => {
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

    try {
      await db.transaction(async (tx) => {
        const rows = await tx
          .select()
          .from(serviceBookings)
          .where(eq(serviceBookings.id, id))
          .limit(1)
          .for('update')
        const booking = rows[0]
        if (!booking) throw new BookingHttpError(404, 'NOT_FOUND', 'Booking tidak ditemukan.')
        if (booking.providerProfileId !== profile.id) {
          throw new BookingHttpError(403, 'FORBIDDEN', 'Booking ini bukan milik perusahaan Anda.')
        }
        if (booking.closedAt) {
          throw new BookingHttpError(
            409,
            'CLOSED_TRANSACTION',
            'Transaksi sudah ditutup dan tidak dapat diubah.',
          )
        }
        if (!canSubmitReportForStatus(booking.status)) {
          throw new BookingHttpError(
            409,
            'INVALID_STATUS',
            'Laporan layanan tidak dapat dikirim pada status booking saat ini.',
          )
        }

        await tx.insert(serviceReports).values({
          serviceBookingId: id,
          submittedBy: user.id,
          reportData: {
            workPerformed: body.workPerformed,
            quantityHandled: body.quantityHandled ?? null,
            findings: body.findings ?? '',
            notes: body.notes ?? '',
          },
          attachments: body.attachments ?? [],
          status: 'submitted',
          submittedAt: new Date(),
        })
        await tx
          .update(serviceBookings)
          .set({ status: 'report_submitted' })
          .where(eq(serviceBookings.id, id))
      })

      const detail = await getBookingDetail(id, { id: user.id, role: user.role })
      return c.json({ data: detail }, 201)
    } catch (error) {
      return respondBookingError(c, error)
    }
  },
)
