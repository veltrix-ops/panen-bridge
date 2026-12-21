import { Hono } from 'hono'
import { requireAuth, requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { notImplemented } from './helpers'

/**
 * Template Fase 4 — keputusan buyer atas offer dan konfirmasi supplier.
 * TODO(P4.8–P4.10, P4.18–P4.23): transaksi + row lock untuk mencegah komitmen ganda.
 */
export const offerRoutes = new Hono<AppEnv>()

offerRoutes.use('*', requireAuth)

offerRoutes.post('/:id/accept', requireRole('buyer'), (c) =>
  notImplemented(c, 'Fase 4', 'Accept offer belum memakai transaksi database (P4.8, P4.19–P4.21).'),
)

offerRoutes.post('/:id/reject', requireRole('buyer'), (c) =>
  notImplemented(c, 'Fase 4', 'Reject offer belum diaktifkan (P4.9).'),
)

offerRoutes.post('/:id/confirm-commitment', requireRole('supplier'), (c) =>
  notImplemented(c, 'Fase 4', 'Konfirmasi komitmen supplier belum diaktifkan (P4.18).'),
)
