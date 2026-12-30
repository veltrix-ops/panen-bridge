/** Helper tanggal kalender (YYYY-MM-DD) berbasis UTC. */
/* Round-trip ke ISO biar tanggal ngaco kayak 2026-02-30 ketolak. */
export function isIsoCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

/* Tanggal hari ini versi UTC, bukan jam lokal server. */
export function utcDateString(date = new Date()): string {
  return date.toISOString().slice(0, 10)
}
