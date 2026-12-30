/** Entry API Hono: pasang middleware (CSRF, sesi) lalu mount semua route di bawah /api. */
import { Hono } from 'hono'
import type { Context } from 'hono'
import { appOrigins } from './env.js'
import { loadSession } from './middleware/auth.js'
import { adminRoutes } from './routes/admin.js'
import { authRoutes } from './routes/auth.js'
import { batchRoutes } from './routes/batches.js'
import { bookingRoutes } from './routes/bookings.js'
import { groupChatRoutes } from './routes/groupChats.js'
import { privateChatRoutes } from './routes/privateChats.js'
import { buyerAddressRoutes } from './routes/buyerAddresses.js'
import { buyerRequestRoutes } from './routes/buyerRequests.js'
import { demoRoutes } from './routes/demo.js'
import { historyRoutes } from './routes/history.js'
import { offerRoutes } from './routes/offers.js'
import { poolRoutes } from './routes/pools.js'
import { profileRoutes } from './routes/profiles.js'
import { providerRoutes } from './routes/providers.js'
import { reviewRoutes } from './routes/reviews.js'
import { wilayahRoutes } from './routes/wilayah.js'
import { quotationRoutes, serviceRequestRoutes } from './routes/serviceRequests.js'
import type { AppEnv } from './types.js'

/** instance utama, dipakai server lokal dan handler serverless */
export const app = new Hono<AppEnv>()

/** Origin dari request itu sendiri (mendukung reverse proxy). */
function requestOrigin(c: Context<AppEnv>): string | null {
  const host = c.req.header('x-forwarded-host') ?? c.req.header('host')
  if (!host) return null
  const forwardedProto = c.req.header('x-forwarded-proto')
  const proto = forwardedProto ?? new URL(c.req.url).protocol.replace(':', '')
  return `${proto}://${host}`
}

/** CSRF sederhana: tolak mutasi dari origin asing, izinkan same-origin. */
app.use('/api/*', async (c, next) => {
  const method = c.req.method
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const origin = c.req.header('origin')
    if (origin && origin !== requestOrigin(c) && !appOrigins().includes(origin)) {
      return c.json(
        { error: { code: 'CSRF_ORIGIN', message: 'Origin tidak diizinkan untuk permintaan ini.' } },
        403,
      )
    }
  }
  await next()
})

// Endpoint publik
app.get('/api/health', (c) =>
  c.json({
    ok: true,
    service: 'panenbridge-api',
    time: new Date().toISOString(),
  }),
)

// Middleware autentikasi sesi
app.use('/api/*', loadSession)


/* daftar route per domain */
app.route('/api', authRoutes)
app.route('/api/admin', adminRoutes)
app.route('/api/demo', demoRoutes)
app.route('/api/buyer/requests', buyerRequestRoutes)
app.route('/api/buyer/addresses', buyerAddressRoutes)
/* alias: /api/requests pakai router yang sama dengan /api/buyer/requests */
app.route('/api/requests', buyerRequestRoutes)
app.route('/api/pools', poolRoutes)
app.route('/api/offers', offerRoutes)
app.route('/api/batches', batchRoutes)
app.route('/api/providers', providerRoutes)
app.route('/api/service-requests', serviceRequestRoutes)
app.route('/api/quotations', quotationRoutes)
app.route('/api/bookings', bookingRoutes)
app.route('/api/group-chats', groupChatRoutes)
app.route('/api/private-chats', privateChatRoutes)
app.route('/api/history', historyRoutes)
app.route('/api/wilayah', wilayahRoutes)
app.route('/api', reviewRoutes)
app.route('/api', profileRoutes)

/* fallback 404 dalam format JSON yang seragam */
app.notFound((c) =>
  c.json({ error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan.' } }, 404),
)

/* error tak terduga: detail cukup di log server, klien dapat pesan generik */
app.onError((error, c) => {
  console.error('[api]', error)
  return c.json(
    { error: { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada server.' } },
    500,
  )
})

export default app;