import { Hono } from 'hono'
import { requireAuth } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { listWilayah, PARENT_PATTERN, WilayahUnavailableError, type WilayahLevel } from '../services/wilayah.js'

export const wilayahRoutes = new Hono<AppEnv>()

wilayahRoutes.use('*', requireAuth)

wilayahRoutes.get('/:level/:parent?', async (c) => {
  const level = c.req.param('level') as WilayahLevel
  const parent = c.req.param('parent') ?? ''
  const valid = level === 'provinces' ? parent === '' : PARENT_PATTERN[level]?.test(parent)
  if (!valid) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Kode wilayah tidak valid.' } }, 400)
  }
  try {
    const data = await listWilayah(level, parent)
    c.header('Cache-Control', 'private, max-age=3600')
    return c.json({ data })
  } catch (error) {
    if (!(error instanceof WilayahUnavailableError)) throw error
    return c.json({ error: { code: 'WILAYAH_UNAVAILABLE', message: error.message } }, 502)
  }
})
