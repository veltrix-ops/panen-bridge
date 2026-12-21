import { Hono } from 'hono'
import { requireAuth, requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { notImplemented } from './helpers'

/**
 * Template Fase 6 — service request & quotation.
 * TODO(P6.5–P6.12): request terhubung ke pool/RFQ, quotation, penerimaan buyer.
 */
export const serviceRequestRoutes = new Hono<AppEnv>()

serviceRequestRoutes.use('*', requireAuth)

serviceRequestRoutes.get('/', (c) =>
  notImplemented(c, 'Fase 6', 'Daftar service request per role belum diambil dari database (P6.8).'),
)

serviceRequestRoutes.post('/', requireRole('buyer'), (c) =>
  notImplemented(c, 'Fase 6', 'Request layanan belum terhubung ke pool/RFQ (P6.5–P6.6).'),
)

serviceRequestRoutes.get('/:id', (c) =>
  notImplemented(c, 'Fase 6', 'Detail service request belum diambil dari database (P6.9).'),
)

serviceRequestRoutes.post('/:id/quotations', requireRole('service_provider'), (c) =>
  notImplemented(c, 'Fase 6', 'Submit quotation provider belum diaktifkan (P6.10).'),
)

export const quotationRoutes = new Hono<AppEnv>()

quotationRoutes.use('*', requireAuth)

quotationRoutes.post('/:id/accept', requireRole('buyer'), (c) =>
  notImplemented(c, 'Fase 6', 'Terima quotation + buat booking belum memakai transaksi (P6.11–P6.12).'),
)

quotationRoutes.post('/:id/reject', requireRole('buyer'), (c) =>
  notImplemented(c, 'Fase 6', 'Tolak quotation belum diaktifkan (P6.11).'),
)
