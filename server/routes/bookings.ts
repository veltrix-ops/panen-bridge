import { Hono } from 'hono'
import { requireAuth, requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { notImplemented } from './helpers'

/**
 * Template Fase 6 — booking & laporan layanan.
 * TODO(P6.13–P6.15): update status booking sesuai workflow, laporan layanan.
 */
export const bookingRoutes = new Hono<AppEnv>()

bookingRoutes.use('*', requireAuth)

bookingRoutes.get('/', (c) =>
  notImplemented(c, 'Fase 6', 'Daftar booking per role belum diambil dari database (P6.13).'),
)

bookingRoutes.get('/:id', (c) =>
  notImplemented(c, 'Fase 6', 'Detail booking belum diambil dari database (P6.14).'),
)

bookingRoutes.patch('/:id/status', requireRole('service_provider'), (c) =>
  notImplemented(c, 'Fase 6', 'Update status booking belum divalidasi terhadap workflow (P6.14).'),
)

bookingRoutes.post('/:id/reports', requireRole('service_provider'), (c) =>
  notImplemented(c, 'Fase 6', 'Laporan layanan belum diaktifkan (P6.15).'),
)
