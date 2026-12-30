/** Sumber tunggal semua status: label Indonesia + warna badge, dipakai FE dan BE. */
// tone menentukan warna badge.
export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral'

export interface StatusMeta {
  label: string
  tone: StatusTone
}

// permintaan pembeli (RFQ).
export const RFQ_STATUS = {
  draft: { label: 'Draf', tone: 'neutral' },
  open: { label: 'Terbuka', tone: 'success' },
  partially_fulfilled: { label: 'Terpenuhi sebagian', tone: 'warning' },
  fulfilled: { label: 'Terpenuhi', tone: 'success' },
  closed: { label: 'Ditutup', tone: 'neutral' },
  cancelled: { label: 'Dibatalkan', tone: 'danger' },
} as const satisfies Record<string, StatusMeta>

// PanenPool, wadah gabungan pasokan.
export const POOL_STATUS = {
  open: { label: 'Terbuka', tone: 'success' },
  target_reached: { label: 'Target tercapai', tone: 'warning' },
  intake_closed: { label: 'Intake ditutup', tone: 'neutral' },
  in_collection: { label: 'Dalam pengumpulan', tone: 'warning' },
  quality_check: { label: 'Pemeriksaan mutu', tone: 'warning' },
  completed: { label: 'Selesai', tone: 'success' },
  reopened: { label: 'Dibuka kembali', tone: 'warning' },
  cancelled: { label: 'Dibatalkan', tone: 'danger' },
} as const satisfies Record<string, StatusMeta>

// kontribusi pemasok.
export const OFFER_STATUS = {
  submitted: { label: 'Diajukan', tone: 'neutral' },
  pending_approval: { label: 'Menunggu persetujuan', tone: 'warning' },
  accepted: { label: 'Disetujui buyer', tone: 'success' },
  rejected: { label: 'Ditolak', tone: 'danger' },
  committed: { label: 'Berkomitmen', tone: 'success' },
  harvesting: { label: 'Masa panen', tone: 'warning' },
  ready_for_pickup: { label: 'Siap dijemput', tone: 'warning' },
  partially_received: { label: 'Diterima sebagian', tone: 'warning' },
  received: { label: 'Pasokan diterima', tone: 'success' },
  cancelled: { label: 'Dibatalkan', tone: 'neutral' },
  failed: { label: 'Gagal', tone: 'danger' },
} as const satisfies Record<string, StatusMeta>

// batch fisik barang.
export const BATCH_STATUS = {
  expected: { label: 'Diharapkan', tone: 'neutral' },
  received: { label: 'Diterima', tone: 'success' },
  inspection_pending: { label: 'Menunggu inspeksi', tone: 'warning' },
  partially_passed: { label: 'Lolos sebagian', tone: 'warning' },
  passed: { label: 'Lolos', tone: 'success' },
  rejected: { label: 'Ditolak', tone: 'danger' },
  reinspection_required: { label: 'Perlu inspeksi ulang', tone: 'warning' },
} as const satisfies Record<string, StatusMeta>

// status dokumen inspeksi.
export const INSPECTION_STATUS = {
  draft: { label: 'Draf', tone: 'neutral' },
  submitted: { label: 'Terkirim', tone: 'success' },
  reviewed: { label: 'Ditinjau', tone: 'success' },
  reinspection_required: { label: 'Perlu inspeksi ulang', tone: 'warning' },
  voided: { label: 'Dibatalkan', tone: 'neutral' },
} as const satisfies Record<string, StatusMeta>

// hasil mutunya.
export const INSPECTION_RESULT = {
  passed: { label: 'Lolos', tone: 'success' },
  partially_passed: { label: 'Lolos sebagian', tone: 'warning' },
  rejected: { label: 'Ditolak', tone: 'danger' },
} as const satisfies Record<string, StatusMeta>

// permintaan layanan ke mitra.
export const SERVICE_REQUEST_STATUS = {
  requested: { label: 'Diminta', tone: 'warning' },
  quoted: { label: 'Diberi penawaran', tone: 'warning' },
  accepted: { label: 'Diterima', tone: 'success' },
  declined: { label: 'Ditolak', tone: 'danger' },
  cancelled: { label: 'Dibatalkan', tone: 'neutral' },
} as const satisfies Record<string, StatusMeta>

// penawaran harga mitra.
export const QUOTATION_STATUS = {
  submitted: { label: 'Diajukan', tone: 'warning' },
  accepted: { label: 'Diterima', tone: 'success' },
  rejected: { label: 'Ditolak', tone: 'danger' },
  expired: { label: 'Kedaluwarsa', tone: 'neutral' },
} as const satisfies Record<string, StatusMeta>

// booking layanan.
export const BOOKING_STATUS = {
  scheduled: { label: 'Terjadwal', tone: 'warning' },
  in_progress: { label: 'Berjalan', tone: 'warning' },
  report_submitted: { label: 'Laporan dikirim', tone: 'warning' },
  accepted_by_client: { label: 'Diterima klien', tone: 'success' },
  completed: { label: 'Selesai', tone: 'success' },
  disputed: { label: 'Disengketakan', tone: 'danger' },
  cancelled: { label: 'Dibatalkan', tone: 'neutral' },
} as const satisfies Record<string, StatusMeta>

// verifikasi profil.
export const VERIFICATION_STATUS = {
  unverified: { label: 'Belum diverifikasi', tone: 'neutral' },
  pending: { label: 'Menunggu verifikasi', tone: 'warning' },
  verified: { label: 'Terverifikasi', tone: 'success' },
  rejected: { label: 'Ditolak', tone: 'danger' },
} as const satisfies Record<string, StatusMeta>

// penugasan mitra pada permintaan.
export const SERVICE_ASSIGNMENT_STATUS = {
  assigned: { label: 'Ditugaskan', tone: 'warning' },
  accepted: { label: 'Diterima provider', tone: 'success' },
  rejected: { label: 'Ditolak provider', tone: 'danger' },
  cancelled: { label: 'Dibatalkan', tone: 'neutral' },
} as const satisfies Record<string, StatusMeta>

/** Status penugasan yang masih aktif dan memberi akses ke transaksi. */
export const ACTIVE_SERVICE_ASSIGNMENT_STATUSES = ['assigned', 'accepted'] as const

// laporan kerja mitra.
export const SERVICE_REPORT_STATUS = {
  draft: { label: 'Draf', tone: 'neutral' },
  submitted: { label: 'Terkirim', tone: 'success' },
  accepted: { label: 'Diterima', tone: 'success' },
  revision_requested: { label: 'Perlu revisi', tone: 'warning' },
} as const satisfies Record<string, StatusMeta>

// registry biar bisa lookup by domain.
export const STATUS_MAPS = {
  rfq: RFQ_STATUS,
  pool: POOL_STATUS,
  offer: OFFER_STATUS,
  batch: BATCH_STATUS,
  inspection: INSPECTION_STATUS,
  inspectionResult: INSPECTION_RESULT,
  serviceRequest: SERVICE_REQUEST_STATUS,
  quotation: QUOTATION_STATUS,
  booking: BOOKING_STATUS,
  verification: VERIFICATION_STATUS,
  serviceAssignment: SERVICE_ASSIGNMENT_STATUS,
  serviceReport: SERVICE_REPORT_STATUS,
} as const

export type StatusDomain = keyof typeof STATUS_MAPS

// Status tak dikenal tetap tampil apa adanya (neutral), UI gak crash.
export function statusMeta(domain: StatusDomain, status: string): StatusMeta {
  const map = STATUS_MAPS[domain] as Record<string, StatusMeta>
  return map[status] ?? { label: status, tone: 'neutral' }
}

/** Status offer yang dihitung sebagai komitmen aktif (PRD §5.2, §6.3). */
export const COMMITTED_OFFER_STATUSES = [
  'committed',
  'harvesting',
  'ready_for_pickup',
  'partially_received',
  'received',
] as const

/** Pengajuan yang jumlah atau harganya masih boleh diubah pemasok (selama belum ada batch). */
export const EDITABLE_OFFER_STATUSES = [
  'submitted',
  'pending_approval',
  'accepted',
  'committed',
  'harvesting',
  'ready_for_pickup',
] as const

/** Status offer yang membuat supplier berhak menjadi anggota Group Chat request. */
export const CHAT_ELIGIBLE_OFFER_STATUSES = [
  'submitted',
  'pending_approval',
  'accepted',
  'committed',
  'harvesting',
  'ready_for_pickup',
  'partially_received',
  'received',
] as const
