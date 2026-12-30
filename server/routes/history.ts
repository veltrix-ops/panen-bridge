/** Endpoint riwayat transaksi, isinya beda sesuai role user yang login. */
import { Hono } from 'hono'
import { requireAuth } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { getHistory } from '../repositories/history.js'

export const historyRoutes = new Hono<AppEnv>()

/* Semua route di sini wajib login. */
historyRoutes.use('*', requireAuth)

historyRoutes.get('/', async (c) => {
  const user = c.get('user')!
  const data = await getHistory(user.id, user.role, {
    status: c.req.query('status') as 'completed' | 'cancelled' | undefined,
    q: c.req.query('q'),
  })
  return c.json({ data })
})
