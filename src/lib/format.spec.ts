/* Test formatAge: umur relatif, lewat setahun jadi tanggal biasa. */
import { describe, expect, it } from 'vitest'
import { formatAge, formatDate } from './format'

describe('formatAge', () => {
  /* "now" dikunci biar hasil test deterministik */
  const now = Date.UTC(2027, 0, 1)
  const ago = (seconds: number) => new Date(now - seconds * 1000).toISOString()

  it('memilih satuan sesuai umur', () => {
    const cases: [number, string][] = [
      [5, '5 detik lalu'],
      [120, '2 menit lalu'],
      [7200, '2 jam lalu'],
      [3 * 86_400, '3 hari lalu'],
      [14 * 86_400, '2 minggu lalu'],
      [90 * 86_400, '3 bulan lalu'],
    ]
    for (const [seconds, label] of cases) expect(formatAge(ago(seconds), now)).toBe(label)
    expect(formatAge(ago(400 * 86_400), now)).toBe(formatDate(ago(400 * 86_400)))
  })
})
