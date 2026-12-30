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
  requiredSchedule?: string
}

/* format angka gaya Indonesia */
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

/* draft permintaan layanan dari data RFQ */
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
    requiredSchedule: input.requiredSchedule || input.deadline,
    scope: notes ? `${base} Catatan Buyer: ${notes}` : base,
  }
}

/** Jeda default (hari sebelum tenggat request) mengikuti urutan kerja pascapanen. */
const SERVICE_LEAD_DAYS: Record<string, number> = {
  'Drying Service': 6,
  Pengeringan: 6,
  'Collection Hub': 5,
  'Quality Inspection': 4,
  'Packing House': 3,
  'Transportasi & Logistik': 2,
}

/* layanan tak dikenal dianggap H-3 */
export function serviceLeadDays(serviceType: string): number {
  return SERVICE_LEAD_DAYS[serviceType] ?? 3
}

/* geser tanggal YYYY-MM-DD pakai UTC biar tidak kena efek timezone */
export function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(value.getTime())) return date
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

/** Jadwal estimasi: H-n dari tenggat, tidak pernah sebelum `earliest`. */
/** tenggat permintaan paling cepat sekian hari dari hari ini. */
export const MIN_DEADLINE_DAYS = 7

export function defaultServiceSchedule(deadline: string, serviceType: string, earliest = ''): string {
  const scheduled = shiftDate(deadline, -serviceLeadDays(serviceType))
  return earliest && scheduled < earliest ? earliest : scheduled
}
