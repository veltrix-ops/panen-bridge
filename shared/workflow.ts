/**
 * Aturan transisi status layanan PanenPartner.
 * Dipakai backend (validasi) dan UI (tombol aksi) agar konsisten.
 */

export const BOOKING_STATUS_VALUES = [
  'scheduled',
  'in_progress',
  'report_submitted',
  'accepted_by_client',
  'completed',
  'disputed',
  'cancelled',
] as const

export type BookingStatusValue = (typeof BOOKING_STATUS_VALUES)[number]

/** Status yang boleh ditetapkan Provider pada booking miliknya. */
export const PROVIDER_BOOKING_TARGETS: Record<BookingStatusValue, BookingStatusValue[]> = {
  scheduled: ['in_progress', 'cancelled'],
  in_progress: ['report_submitted', 'cancelled'],
  report_submitted: ['completed'],
  accepted_by_client: ['completed'],
  completed: [],
  disputed: [],
  cancelled: [],
}

/** type guard buat string mentah dari request/DB */
export function isBookingStatus(value: string): value is BookingStatusValue {
  return (BOOKING_STATUS_VALUES as readonly string[]).includes(value)
}

/** tombol aksi yang valid dari status sekarang (copy biar aman dimutasi) */
export function providerBookingTargets(status: string): BookingStatusValue[] {
  if (!isBookingStatus(status)) return []
  return [...PROVIDER_BOOKING_TARGETS[status]]
}

/** validasi transisi di backend */
export function canProviderUpdateBookingStatus(from: string, to: string): boolean {
  if (!isBookingStatus(from) || !isBookingStatus(to)) return false
  return PROVIDER_BOOKING_TARGETS[from].includes(to)
}

/** status final: gak bisa diubah lagi */
export const TERMINAL_POOL_STATUSES = ['completed', 'cancelled'] as const

export const TERMINAL_BOOKING_STATUSES = ['completed', 'cancelled'] as const

/** pool cuma bisa ditutup selama transaksinya masih jalan */
export const POOL_CLOSE_ALLOWED_STATUSES = [
  'open',
  'target_reached',
  'intake_closed',
  'in_collection',
  'quality_check',
] as const

export function isTerminalPoolStatus(status: string): boolean {
  return (TERMINAL_POOL_STATUSES as readonly string[]).includes(status)
}

export function isTerminalBookingStatus(status: string): boolean {
  return (TERMINAL_BOOKING_STATUSES as readonly string[]).includes(status)
}

export function canClosePool(status: string): boolean {
  return (POOL_CLOSE_ALLOWED_STATUSES as readonly string[]).includes(status)
}

/** quotation hanya diterima sebelum permintaan layanan diputuskan */
export const QUOTABLE_REQUEST_STATUSES = ['requested', 'quoted'] as const

export function canSubmitQuotationForStatus(status: string): boolean {
  return (QUOTABLE_REQUEST_STATUSES as readonly string[]).includes(status)
}

/** laporan kerja boleh dikirim selama booking belum selesai */
export const REPORTABLE_BOOKING_STATUSES = [
  'scheduled',
  'in_progress',
  'report_submitted',
] as const

export function canSubmitReportForStatus(status: string): boolean {
  return (REPORTABLE_BOOKING_STATUSES as readonly string[]).includes(status)
}
