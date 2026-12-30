/** Tipe agenda kalender + warna titik per jenisnya. */
export const SCHEDULE_KINDS = {
  deadline: { label: 'Deadline', dot: 'bg-danger' },
  service: { label: 'Jadwal layanan', dot: 'bg-primary' },
  supply: { label: 'Pasokan tersedia', dot: 'bg-warning' },
} as const

export interface ScheduleEvent {
  date: string
  kind: keyof typeof SCHEDULE_KINDS
  title: string
  to: string
}

/** Buang agenda tanpa tanggal dan agenda kembar. */
export function scheduleEvents(
  events: (Omit<ScheduleEvent, 'date'> & { date: string | null | undefined })[],
): ScheduleEvent[] {
  const unique = new Map<string, ScheduleEvent>()
  for (const event of events) {
    if (!event.date) continue
    const date = event.date.slice(0, 10)
    unique.set(`${date}|${event.kind}|${event.title}`, { ...event, date })
  }
  return [...unique.values()]
}
