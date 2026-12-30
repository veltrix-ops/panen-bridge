// Unit test helper tanggal: validasi format ISO dan pergeseran zona ke UTC.
import { describe, expect, it } from 'vitest'
import { isIsoCalendarDate, utcDateString } from './date.js'

describe('isIsoCalendarDate', () => {
  it('accepts real calendar dates in ISO format', () => {
    expect(isIsoCalendarDate('2026-02-28')).toBe(true)
    expect(isIsoCalendarDate('2024-02-29')).toBe(true)
  })

  it.each(['2026-99-99', '2026-02-29', '2026-4-09', 'not-a-date'])('rejects invalid date %s', (value) => {
    expect(isIsoCalendarDate(value)).toBe(false)
  })
})

describe('utcDateString', () => {
  it('returns the UTC calendar date', () => {
    expect(utcDateString(new Date('2026-12-30T23:59:00-03:00'))).toBe('2026-12-31')
  })
})
