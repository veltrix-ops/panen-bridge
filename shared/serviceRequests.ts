/**
 * Aturan pembentukan permintaan layanan yang diturunkan dari RFQ Buyer.
 * Dipakai backend saat RFQ dengan Service Provider dibuat agar penugasan
 * langsung memiliki permintaan layanan yang dapat di-quote.
 */

export interface AutoServiceRequestInput {
  title: string
  serviceType: string
  targetQuantity: number
  unit: string
  destination: string
  regionNames: (string | null | undefined)[]
  notes?: string | null
  deadline: string
}

function formatQuantity(value: number): string {
  if (!Number.isFinite(value)) return String(value)
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value)
}

/** Lokasi layanan mengikuti wilayah target Supplier, fallback ke tujuan pengiriman. */
export function deriveServiceLocation(
  regionNames: (string | null | undefined)[],
  destination: string,
): string {
  const label = regionNames
    .map((part) => (part ?? '').trim())
    .filter(Boolean)
    .join(', ')
  return label || destination.trim() || 'Lokasi belum ditentukan'
}

export function buildAutoServiceRequestDraft(input: AutoServiceRequestInput): {
  serviceType: string
  location: string
  requiredSchedule: string
  scope: string
} {
  const quantity = `${formatQuantity(input.targetQuantity)} ${input.unit}`
  const base = `Layanan ${input.serviceType} untuk RFQ "${input.title}" (${quantity}).`
  const notes = (input.notes ?? '').trim()
  return {
    serviceType: input.serviceType,
    location: deriveServiceLocation(input.regionNames, input.destination),
    requiredSchedule: input.deadline,
    scope: notes ? `${base} Catatan Buyer: ${notes}` : base,
  }
}
