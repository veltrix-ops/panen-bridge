/** Unit test agenda: buang event tanpa tanggal dan yang duplikat. */
import { describe, expect, it } from 'vitest'
import { scheduleEvents } from './schedule'

describe('scheduleEvents', () => {
  it('membuang agenda tanpa tanggal dan yang kembar', () => {
    const event = { kind: 'deadline' as const, title: 'A', to: '/a' }
    const result = scheduleEvents([
      { ...event, date: '2027-01-02' },
      { ...event, date: '2027-01-02T00:00:00.000Z' },
      { ...event, date: null },
    ])
    expect(result).toEqual([{ ...event, date: '2027-01-02' }])
  })
})
