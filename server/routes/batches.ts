import { Hono } from 'hono'
import { requireAuth, requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { notImplemented } from './helpers'

/**
 * Template Fase 5 — batch & inspeksi PanenProof.
 * TODO(P5.1–P5.11): validasi passed + rejected <= received, riwayat inspeksi.
 * Upload foto memakai placeholder (keputusan scope MVP).
 */
export const batchRoutes = new Hono<AppEnv>()

batchRoutes.use('*', requireAuth)

batchRoutes.get('/:id', (c) =>
  notImplemented(c, 'Fase 5', 'Detail batch belum diambil dari database (P5.5–P5.8).'),
)

batchRoutes.post('/', requireRole('service_provider'), (c) =>
  notImplemented(c, 'Fase 5', 'Pencatatan batch baru belum diaktifkan (P5.1–P5.2).'),
)

batchRoutes.patch('/:id/receipt', requireRole('service_provider'), (c) =>
  notImplemented(c, 'Fase 5', 'Pencatatan penerimaan batch belum diaktifkan (P5.5).'),
)

batchRoutes.get('/:id/inspections', (c) =>
  notImplemented(c, 'Fase 5', 'Riwayat inspeksi batch belum diambil dari database (P5.8).'),
)

batchRoutes.post('/:id/inspections', requireRole('service_provider'), (c) =>
  notImplemented(c, 'Fase 5', 'Submit inspeksi mutu belum divalidasi terhadap received (P5.8–P5.10).'),
)
