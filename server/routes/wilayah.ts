/* Proxy data wilayah Indonesia (provinsi sampai desa) buat form alamat. */
import { Hono } from 'hono'
import { findByPostalCode } from '../services/kodepos.js'
import { requireAuth } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { listWilayah, PARENT_PATTERN, WilayahUnavailableError, type WilayahLevel } from '../services/wilayah.js'

export const wilayahRoutes = new Hono<AppEnv>()

wilayahRoutes.use('*', requireAuth)

/* cari wilayah dari kode pos; harus di atas route /:level */
wilayahRoutes.get('/postal/:code', async (c) => {
  const code = c.req.param('code')
  if (!/^\d{5}$/.test(code)) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Kode pos Indonesia 5 digit.' } }, 400)
  }
  try {
    return c.json({ data: await findByPostalCode(code) })
  } catch (error) {
    if (!(error instanceof WilayahUnavailableError)) throw error
    return c.json({ error: { code: 'WILAYAH_UNAVAILABLE', message: error.message } }, 502)
  }
})

/* cek format kode parent dulu sebelum diteruskan ke service */
wilayahRoutes.get('/:level/:parent?', async (c) => {
  const level = c.req.param('level') as WilayahLevel
  const parent = c.req.param('parent') ?? ''
  const valid = level === 'provinces' ? parent === '' : PARENT_PATTERN[level]?.test(parent)
  if (!valid) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Kode wilayah tidak valid.' } }, 400)
  }
  try {
    const data = await listWilayah(level, parent)
    /* data wilayah jarang berubah, cache 1 jam di browser */
    c.header('Cache-Control', 'private, max-age=3600')
    return c.json({ data })
  } catch (error) {
    /* sumber wilayah down dibalas 502, error lain biarkan naik */
    if (!(error instanceof WilayahUnavailableError)) throw error
    return c.json({ error: { code: 'WILAYAH_UNAVAILABLE', message: error.message } }, 502)
  }
})
