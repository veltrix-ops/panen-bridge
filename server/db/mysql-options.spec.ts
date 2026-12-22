import { describe, expect, it } from 'vitest'
import { isLoopbackHost } from './mysql-options'

describe('isLoopbackHost', () => {
  it.each(['localhost', '127.0.0.1', '::1', '[::1]'])('allows loopback host %s', (host) => {
    expect(isLoopbackHost(host)).toBe(true)
  })

  it('does not allow public key retrieval for remote hosts', () => {
    expect(isLoopbackHost('db.example.com')).toBe(false)
  })
})
