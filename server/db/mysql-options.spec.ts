import { describe, expect, it } from 'vitest'
import { shouldAllowPublicKeyRetrieval } from './mysql-options'

describe('shouldAllowPublicKeyRetrieval', () => {
  it.each(['localhost', '127.0.0.1', '::1', '[::1]'])('allows loopback host %s', (host) => {
    expect(shouldAllowPublicKeyRetrieval(host)).toBe(true)
  })

  it('allows the Docker Compose database hostname only when enabled', () => {
    expect(shouldAllowPublicKeyRetrieval('db')).toBe(false)
    expect(shouldAllowPublicKeyRetrieval('db', true)).toBe(true)
  })

  it('does not allow public key retrieval for remote hosts', () => {
    expect(shouldAllowPublicKeyRetrieval('db.example.com', true)).toBe(false)
  })
})
