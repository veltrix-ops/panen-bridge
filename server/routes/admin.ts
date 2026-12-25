import { Hono } from 'hono'
import { requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { getAdminOverview } from '../repositories/adminOverview'

/** Monitoring admin: ringkasan operasional lintas peran. */
export const adminRoutes = new Hono<AppEnv>()

adminRoutes.use('*', requireRole('admin'))

adminRoutes.get('/overview', async (c) => {
  const data = await getAdminOverview()
  return c.json({ data })
})
