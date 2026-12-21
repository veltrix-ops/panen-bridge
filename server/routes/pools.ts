import { Hono } from 'hono'
import { requireAuth, requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { notImplemented } from './helpers'

/**
 * Template Fase 4–5 — PanenPool & PanenProof (baca).
 * TODO(P4.19–P4.24, P5.3–P5.10): agregasi tiga metrik dari offer & batch.
 */
export const poolRoutes = new Hono<AppEnv>()

poolRoutes.use('*', requireAuth)

poolRoutes.get('/:id', (c) =>
  notImplemented(c, 'Fase 4', 'Detail pool (committed/received/QC-passed terpisah) belum diambil dari database (P4.24).'),
)

poolRoutes.get('/:id/offers', (c) =>
  notImplemented(c, 'Fase 4', 'Daftar offer pool belum diambil dari database (P4.7).'),
)

poolRoutes.post('/:id/offers', requireRole('supplier'), (c) =>
  notImplemented(c, 'Fase 4', 'Submit offer supplier belum diaktifkan (P4.14–P4.15).'),
)

poolRoutes.get('/:id/batches', (c) =>
  notImplemented(c, 'Fase 5', 'Daftar batch pool belum diambil dari database (P5.3–P5.6).'),
)

poolRoutes.get('/:id/proof', (c) =>
  notImplemented(c, 'Fase 5', 'Ringkasan PanenProof (received/passed/rejected/pass rate) belum dihitung (P5.9).'),
)

poolRoutes.post('/:id/reopen', requireRole('buyer', 'admin'), (c) =>
  notImplemented(c, 'Fase 4', 'Buka kembali intake pool belum diaktifkan (PRD §11.3).'),
)
