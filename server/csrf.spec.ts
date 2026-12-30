// @vitest-environment node
/** Test proteksi CSRF berbasis header Origin di API. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { app } from './app.js'

/* Simpan env asli biar test nggak bocor ke suite lain. */
const originalAppOrigin = process.env.APP_ORIGIN

beforeEach(() => {
  process.env.APP_ORIGIN = 'http://localhost:5173'
})

afterEach(() => {
  if (originalAppOrigin === undefined) delete process.env.APP_ORIGIN
  else process.env.APP_ORIGIN = originalAppOrigin
})

/* Logout dipilih karena POST paling ringan buat ngetes middleware. */
function postLogout(headers: Record<string, string>) {
  return app.request('http://localhost:8787/api/auth/logout', { method: 'POST', headers })
}

describe('CSRF origin check', () => {
  it('allows same-origin requests when the built app is served on 8787', async () => {
    const response = await postLogout({ host: 'localhost:8787', origin: 'http://localhost:8787' })
    expect(response.status).toBe(200)
  })

  it('allows the configured frontend origin', async () => {
    const response = await postLogout({ host: 'localhost:8787', origin: 'http://localhost:5173' })
    expect(response.status).toBe(200)
  })

  it('rejects unknown origins', async () => {
    const response = await postLogout({ host: 'localhost:8787', origin: 'https://evil.example' })
    expect(response.status).toBe(403)
    const body = (await response.json()) as { error: { code: string } }
    expect(body.error.code).toBe('CSRF_ORIGIN')
  })

  /* Di belakang reverse proxy, origin dicocokin ke header forwarded. */
  it('respects x-forwarded-host and x-forwarded-proto', async () => {
    const response = await postLogout({
      host: '127.0.0.1:8787',
      'x-forwarded-host': 'demo.example.test',
      'x-forwarded-proto': 'https',
      origin: 'https://demo.example.test',
    })
    expect(response.status).toBe(200)
  })

  it('does not apply origin check to GET requests', async () => {
    const response = await app.request('http://localhost:8787/api/health', {
      headers: { host: 'localhost:8787', origin: 'https://evil.example' },
    })
    expect(response.status).toBe(200)
  })
})
