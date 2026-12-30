/** Route khusus admin di /api/admin. */
import { Hono } from 'hono'
import { requireRole } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { getAdminOverview } from '../repositories/adminOverview.js'

/** Monitoring admin: ringkasan operasional lintas peran. */
export const adminRoutes = new Hono<AppEnv>()

adminRoutes.use('*', requireRole('admin'))

/* data ringkasan untuk dashboard admin */
adminRoutes.get('/overview', async (c) => {
  const data = await getAdminOverview()
  return c.json({ data })
})
