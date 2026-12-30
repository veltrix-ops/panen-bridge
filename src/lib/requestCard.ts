/** Bentuk data kartu permintaan buyer plus aturan statusnya. */
import type { BuyerRequestCountsDto } from '../../shared/dto'
import { statusMeta, type StatusTone } from '../../shared/status'

export interface BuyerRequestItem extends BuyerRequestCountsDto {
  id: string
  title: string
  targetQuantity: number
  committedQuantity: number
  unit: string
  destination: string
  deadline: string
  status: string
  poolId: string
  poolStatus: string
}

// true kalau ada yang nunggu klik buyer
export const needsDecision = (row: BuyerRequestItem) =>
  row.pendingOfferCount > 0 || row.pendingQuotationCount > 0 || Boolean(row.offerChanges?.length)

// fulfilled masih dianggap aktif karena transaksinya belum ditutup
export const isOpenRequest = (row: BuyerRequestItem) =>
  row.status === 'open' || row.status === 'partially_fulfilled' || row.status === 'fulfilled'

/** Satu status per permintaan: keputusan tertunda mengalahkan status RFQ. */
export function requestStatus(row: BuyerRequestItem): { label: string; tone: StatusTone } {
  if (row.pendingOfferCount > 0) return { label: `${row.pendingOfferCount} penawaran baru`, tone: 'warning' }
  if (row.pendingQuotationCount > 0) {
    return { label: `${row.pendingQuotationCount} harga layanan baru`, tone: 'warning' }
  }
  if (row.offerChanges?.length) return { label: 'Perubahan jumlah', tone: 'warning' }
  return statusMeta('rfq', row.status)
}
