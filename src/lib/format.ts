const numberFormatter = new Intl.NumberFormat('id-ID')

export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

export function formatKg(value: number): string {
  return `${formatNumber(value)} kg`
}

export function formatPercent(value: number): string {
  return `${formatNumber(value)}%`
}

function parseDateValue(value: string): Date | null {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
  }
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '-'
  const parsed = parseDateValue(value)
  if (!parsed) return value
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed)
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-'
  const parsed = parseDateValue(value)
  if (!parsed) return value
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed)
}

export function formatMoney(value: number | null | undefined, currency = 'IDR'): string {
  if (value === null || value === undefined) return '-'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: currency || 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatOfferPrice(
  value: number | null | undefined,
  unit: string,
  emptyLabel = 'Belum diisi supplier',
): string {
  if (value === null || value === undefined) return emptyLabel
  return `${formatMoney(value)} / ${unit}`
}
