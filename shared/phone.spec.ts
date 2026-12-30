/** Unit test formatPhone: buang huruf dan kelompokkan nomor lokal maupun +62. */
import { describe, expect, it } from 'vitest'
import { formatPhone } from './phone.js'

describe('formatPhone', () => {
  it('drops letters and groups local and +62 numbers', () => {
    expect(formatPhone('iawjwjaj')).toBe('')
    expect(formatPhone('081234567890')).toBe('0812-3456-7890')
    expect(formatPhone('+62 81234567890')).toBe('+62 812-3456-7890')
    expect(formatPhone(formatPhone('+6591234567'))).toBe('+6591-2345-67')
  })
})
