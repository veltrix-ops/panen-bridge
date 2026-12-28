/** Sisa hari sampai tanggal YYYY-MM-DD; negatif bila sudah lewat. */
export function daysUntil(date: string): number {
  const [year, month, day] = date.split('-').map(Number)
  const now = new Date()
  return Math.round(
    (Date.UTC(year!, month! - 1, day!) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000,
  )
}
