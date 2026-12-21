import { Hono } from 'hono'
import { requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { notImplemented } from './helpers'

/**
 * Template Fase 4 — PanenPool sisi Buyer.
 * TODO(P4.1–P4.10): daftar RFQ, form create, accept/reject offer, detail pool.
 */
export const buyerRequestRoutes = new Hono<AppEnv>()

buyerRequestRoutes.use('*', requireRole('buyer'))

buyerRequestRoutes.get('/', (c) =>
  notImplemented(c, 'Fase 4', 'Daftar RFQ milik buyer belum diambil dari database (P4.2).'),
)

buyerRequestRoutes.post('/', (c) =>
  notImplemented(c, 'Fase 4', 'Create RFQ + PanenPool dalam satu transaksi belum diaktifkan (P4.3–P4.5).'),
)

buyerRequestRoutes.get('/:id', (c) =>
  notImplemented(c, 'Fase 4', 'Detail RFQ + daftar offer belum diambil dari database (P4.6–P4.7).'),
)

buyerRequestRoutes.patch('/:id', (c) =>
  notImplemented(c, 'Fase 4', 'Ubah RFQ sesuai status belum diaktifkan (P4.4).'),
)

buyerRequestRoutes.post('/:id/close', (c) =>
  notImplemented(c, 'Fase 4', 'Tutup RFQ belum diaktifkan (PRD §11.2).'),
)
