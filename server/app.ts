import { Hono } from 'hono'
import type { Context } from 'hono'
import { appOrigins } from './env'
import { loadSession } from './middleware/auth'
import { adminRoutes } from './routes/admin'
import { authRoutes } from './routes/auth'
import { batchRoutes } from './routes/batches'
import { bookingRoutes } from './routes/bookings'
import { groupChatRoutes } from './routes/groupChats'
import { privateChatRoutes } from './routes/privateChats'
import { buyerAddressRoutes } from './routes/buyerAddresses'
import { buyerRequestRoutes } from './routes/buyerRequests'
import { demoRoutes } from './routes/demo'
import { historyRoutes } from './routes/history'
import { offerRoutes } from './routes/offers'
import { poolRoutes } from './routes/pools'
import { profileRoutes } from './routes/profiles'
import { providerRoutes } from './routes/providers'
import { reviewRoutes } from './routes/reviews'
import { wilayahRoutes } from './routes/wilayah'
import { quotationRoutes, serviceRequestRoutes } from './routes/serviceRequests'
import type { AppEnv } from './types'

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

app.use('/api/*', loadSession)

app.get('/api/health', (c) =>
  c.json({ ok: true, service: 'panenbridge-api', time: new Date().toISOString() }),
)

app.route('/api', authRoutes)
app.route('/api/admin', adminRoutes)
app.route('/api/demo', demoRoutes)
app.route('/api/buyer/requests', buyerRequestRoutes)
app.route('/api/buyer/addresses', buyerAddressRoutes)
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

app.notFound((c) =>
  c.json({ error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan.' } }, 404),
)

app.onError((error, c) => {
  console.error('[api]', error)
  return c.json(
    { error: { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada server.' } },
    500,
  )
})
