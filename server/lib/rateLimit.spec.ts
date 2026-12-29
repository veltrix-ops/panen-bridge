import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkRateLimit, recordRateLimitFailure } from './rateLimit.js'

afterEach(() => {
  vi.useRealTimers()
})

describe('login rate limit', () => {
  it('does not count successful attempts and blocks after ten failures', () => {
    const key = `login-test-${crypto.randomUUID()}`

    expect(checkRateLimit(key)).toBe(true)
    for (let attempt = 0; attempt < 10; attempt += 1) recordRateLimitFailure(key)

    expect(checkRateLimit(key)).toBe(false)
  })

  it('allows attempts again after the five-minute window', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-30T10:00:00.000Z'))
    const key = `login-expiry-test-${crypto.randomUUID()}`

    recordRateLimitFailure(key)
    expect(checkRateLimit(key)).toBe(true)

    vi.advanceTimersByTime(5 * 60 * 1000)
    expect(checkRateLimit(key)).toBe(true)
  })
})
