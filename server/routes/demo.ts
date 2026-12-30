/** Route /demo: diagnostik data seed, khusus user yang sudah login. */
import { Hono } from 'hono'
import { requireAuth } from '../middleware/auth.js'
import { getDemoOverview } from '../repositories/demoOverview.js'
import type { AppEnv } from '../types.js'

/**
 * Endpoint diagnostik data demo (Fase 3).
 * KPI dan halaman detail nantinya memakai repository yang sama agar
 * committed / received / QC-passed selalu konsisten.
 */
export const demoRoutes = new Hono<AppEnv>()

demoRoutes.use('*', requireAuth)

demoRoutes.get('/summary', async (c) => {
  const data = await getDemoOverview()
  return c.json({ data })
})
