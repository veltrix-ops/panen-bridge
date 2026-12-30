/** Formatter angka, tanggal, dan uang gaya id-ID. */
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

/** tanggal polos YYYY-MM-DD di-parse sebagai waktu lokal biar gak geser hari */
function parseDateValue(value: string): Date | null {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
  }
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

/** contoh: 5 Jan 2026; kosong jadi "-" */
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

/** tanggal + jam */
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

/** Umur publikasi: detik, menit, jam, hari, minggu, bulan; setahun lebih memakai tanggal. */
export function formatAge(value: string, now = Date.now()): string {
  const seconds = Math.max(0, Math.floor((now - new Date(value).getTime()) / 1000))
  const days = Math.floor(seconds / 86_400)
  if (seconds < 60) return `${seconds} detik lalu`
  if (seconds < 3600) return `${Math.floor(seconds / 60)} menit lalu`
  if (days < 1) return `${Math.floor(seconds / 3600)} jam lalu`
  if (days < 7) return `${days} hari lalu`
  if (days < 30) return `${Math.floor(days / 7)} minggu lalu`
  if (days < 365) return `${Math.floor(days / 30)} bulan lalu`
  return formatDate(value)
}

/** Rupiah tanpa desimal (default IDR) */
export function formatMoney(value: number | null | undefined, currency = 'IDR'): string {
  if (value === null || value === undefined) return '-'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: currency || 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

/** harga per satuan, dengan teks pengganti kalau belum diisi */
export function formatOfferPrice(
  value: number | null | undefined,
  unit: string,
  emptyLabel = 'Belum diisi supplier',
): string {
  if (value === null || value === undefined) return emptyLabel
  return `${formatMoney(value)} / ${unit}`
}
