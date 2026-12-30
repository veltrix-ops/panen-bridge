/** Tipe dan aturan tampilan kontribusi (offer) milik supplier. */
import { statusMeta, EDITABLE_OFFER_STATUSES, type StatusTone } from '../../shared/status'

export interface MyContribution {
  id: string
  title: string
  status: string
  offeredQuantity: number
  acceptedQuantity: number | null
  committedQuantity: number
  proposedPrice: number | null
  rejectionReason: string | null
  availabilityDate: string | null
  initialQuantity: number | null
  pendingQuantity: number | null
  pendingPrice: number | null
  changeDecision: 'accepted' | 'rejected' | null
  targetQuantity: number
  deadline: string
  minRequestQuantity: number | null
  batchCount: number
  requestId: string
  requestStatus: string
  unit: string
}

/** masih boleh diubah selama belum ada batch dan request belum ditutup */
export const canEdit = (row: MyContribution) =>
  (EDITABLE_OFFER_STATUSES as readonly string[]).includes(row.status) &&
  row.batchCount === 0 &&
  row.requestStatus !== 'closed' &&
  row.requestStatus !== 'cancelled'

/** ada pengajuan perubahan yang belum diputuskan buyer */
export const hasPendingChange = (row: MyContribution) => row.pendingQuantity !== null && canEdit(row)

/** Satu status per kontribusi: perubahan yang menunggu mengalahkan status offer. */
export function contributionStatus(row: MyContribution): { label: string; tone: StatusTone } {
  if (hasPendingChange(row)) return { label: 'Perubahan menunggu', tone: 'warning' }
  if (row.status === 'accepted') return { label: 'Perlu konfirmasi', tone: 'warning' }
  return statusMeta('offer', row.status)
}
