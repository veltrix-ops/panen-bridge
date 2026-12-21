import { Hono } from 'hono'
import { requireAuth } from '../middleware/auth'
import type { AppEnv } from '../types'
import { notImplemented } from './helpers'

/**
 * Template Fase 6 — direktori PanenPartner.
 * TODO(P6.1–P6.4): daftar provider + filter jenis layanan & area.
 */
export const providerRoutes = new Hono<AppEnv>()

providerRoutes.use('*', requireAuth)

providerRoutes.get('/', (c) =>
  notImplemented(c, 'Fase 6', 'Direktori provider belum diambil dari database (P6.1–P6.3).'),
)

providerRoutes.get('/:id', (c) =>
  notImplemented(c, 'Fase 6', 'Detail provider dan layanan belum diambil dari database (P6.4).'),
)

providerRoutes.get('/:id/offerings', (c) =>
  notImplemented(c, 'Fase 6', 'Daftar layanan provider belum diambil dari database (P6.4).'),
)
