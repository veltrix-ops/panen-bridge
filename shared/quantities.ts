/**
 * Aturan hitung kuantitas PanenBridge (PRD §5.3, §6.5).
 * Dipakai oleh API, tes, dan (bila perlu) UI — jangan diduplikasi di halaman.
 */

import { COMMITTED_OFFER_STATUSES } from './status.js'

// Set biar cek status committed O(1).
const committedStatuses = new Set<string>(COMMITTED_OFFER_STATUSES)

/** Persentase 1 desimal, aman kalau pembaginya 0. */
export function ratioPercent(part: number, whole: number): number {
  if (whole <= 0) return 0
  return Math.round((part / whole) * 1000) / 10
}

/** Type guard: angka valid dan lebih dari 0. */
export function isPositiveQuantity(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

/** Bentuk minimal data offer yang dibutuhkan untuk hitungan. */
export interface OfferQuantityRow {
  offeredQuantity: number
  acceptedQuantity: number | null
  committedQuantity: number
  status: string
}

/** Bentuk minimal data batch. */
export interface BatchQuantityRow {
  receivedQuantity: number
  passedQuantity: number
  rejectedQuantity: number
}

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0)

/** Hanya offer yang sudah committed (diterima + dikonfirmasi) yang dihitung. */
export function sumCommitted(offers: OfferQuantityRow[]): number {
  return sum(
    offers
      .filter((offer) => committedStatuses.has(offer.status))
      .map((offer) => offer.committedQuantity),
  )
}

/** Total yang ditawarkan, apa pun statusnya. */
export function sumOffered(offers: OfferQuantityRow[]): number {
  return sum(offers.map((offer) => offer.offeredQuantity))
}

/** Total barang yang sudah diterima fisik. */
export function sumReceived(batches: BatchQuantityRow[]): number {
  return sum(batches.map((batch) => batch.receivedQuantity))
}

/** Total yang lolos QC. */
export function sumPassed(batches: BatchQuantityRow[]): number {
  return sum(batches.map((batch) => batch.passedQuantity))
}

/** Total yang ditolak QC. */
export function sumRejected(batches: BatchQuantityRow[]): number {
  return sum(batches.map((batch) => batch.rejectedQuantity))
}

/** Rasio lolos QC terhadap barang diterima. */
export function passRate(passedQuantity: number, receivedQuantity: number): number {
  return ratioPercent(passedQuantity, receivedQuantity)
}

/** Ringkasan angka satu pool untuk progress bar. */
export interface PoolTotals {
  targetQuantity: number
  committedQuantity: number
  receivedQuantity: number
  passedQuantity: number
  rejectedQuantity: number
  passRate: number
  shortfallQuantity: number
  commitmentProgress: number
  receivedProgress: number
  passedProgress: number
}

/** Hitung semua metrik pool sekaligus. Kekurangan dihitung dari yang lolos QC, bukan yang dijanjikan. */
export function computePoolTotals(input: {
  targetQuantity: number
  offers: OfferQuantityRow[]
  batches: BatchQuantityRow[]
}): PoolTotals {
  const committedQuantity = sumCommitted(input.offers)
  const receivedQuantity = sumReceived(input.batches)
  const passedQuantity = sumPassed(input.batches)
  const rejectedQuantity = sumRejected(input.batches)

  return {
    targetQuantity: input.targetQuantity,
    committedQuantity,
    receivedQuantity,
    passedQuantity,
    rejectedQuantity,
    passRate: passRate(passedQuantity, receivedQuantity),
    shortfallQuantity: Math.max(input.targetQuantity - passedQuantity, 0),
    commitmentProgress: ratioPercent(committedQuantity, input.targetQuantity),
    receivedProgress: ratioPercent(receivedQuantity, input.targetQuantity),
    passedProgress: ratioPercent(passedQuantity, input.targetQuantity),
  }
}

/** Status baru RFQ dan pool setelah ada komitmen. */
export interface CommitmentOutcome {
  requestStatus: 'open' | 'partially_fulfilled' | 'fulfilled'
  poolStatus: 'target_reached' | null
  intakeOpen: boolean
}

/**
 * Status RFQ/Pool setelah komitmen supplier dikonfirmasi.
 * Pool tidak otomatis selesai saat target tercapai; hanya intake ditutup.
 */
export function computeCommitmentOutcome(
  targetQuantity: number,
  committedQuantity: number,
): CommitmentOutcome {
  if (targetQuantity > 0 && committedQuantity >= targetQuantity) {
    return { requestStatus: 'fulfilled', poolStatus: 'target_reached', intakeOpen: false }
  }
  if (committedQuantity > 0) {
    return { requestStatus: 'partially_fulfilled', poolStatus: null, intakeOpen: true }
  }
  return { requestStatus: 'open', poolStatus: null, intakeOpen: true }
}

/** Hasil validasi plus pesan error-nya. */
export interface InspectionCheck {
  ok: boolean
  message?: string
}

/** passed + rejected tidak boleh melebihi received (PRD §6.5). */
export function validateInspectionQuantities(input: {
  receivedQuantity: number
  passedQuantity: number
  rejectedQuantity: number
}): InspectionCheck {
  if (input.passedQuantity < 0 || input.rejectedQuantity < 0) {
    return { ok: false, message: 'Kuantitas tidak boleh negatif.' }
  }
  if (input.passedQuantity + input.rejectedQuantity > input.receivedQuantity) {
    return { ok: false, message: 'Passed + rejected tidak boleh melebihi received.' }
  }
  return { ok: true }
}

export type InspectionResultValue = 'passed' | 'partially_passed' | 'rejected'

/**
 * Hasil inspeksi diturunkan dari kuantitas batch, bukan diterima dari input bebas.
 * Mengembalikan null bila belum ada kuantitas yang diperiksa.
 */
export function deriveInspectionResult(input: {
  receivedQuantity: number
  passedQuantity: number
  rejectedQuantity: number
}): InspectionResultValue | null {
  if (input.passedQuantity + input.rejectedQuantity <= 0) return null
  if (input.passedQuantity <= 0) return 'rejected'
  if (input.rejectedQuantity <= 0 && input.passedQuantity >= input.receivedQuantity) return 'passed'
  return 'partially_passed'
}

/** Status batch yang bisa muncul setelah inspeksi. */
export type BatchQualityStatus =
  | 'inspection_pending'
  | 'partially_passed'
  | 'passed'
  | 'rejected'

/** Turunkan status batch dari hasil inspeksi. */
export function deriveBatchStatus(
  result: InspectionResultValue | null,
  receivedQuantity: number,
): BatchQualityStatus {
  if (!result) return 'inspection_pending'
  if (result === 'passed' && receivedQuantity <= 0) return 'inspection_pending'
  return result
}

/** Batas bawah minimum penawaran: 5% dari target, dibulatkan ke atas 2 desimal. */
export function minimumOfferFloor(targetQuantity: number): number {
  if (!(targetQuantity > 0)) return 0
  return Math.ceil(targetQuantity * 5 - 1e-9) / 100
}
