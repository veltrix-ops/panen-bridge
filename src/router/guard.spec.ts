/** Test navigation guard: redirect login, 403 salah role, dan akses publik. fetch di-mock. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from './index'

// bikin Response palsu pengganti jawaban API
function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const unauthorized = () =>
  jsonResponse({ error: { code: 'UNAUTHORIZED', message: 'Sesi tidak valid.' } }, 401)

let testRouter: ReturnType<typeof createAppRouter>

// router dan Pinia baru tiap test biar sesi nggak bocor antar test
beforeEach(() => {
  setActivePinia(createPinia())
  testRouter = createAppRouter(createMemoryHistory())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('route guard', () => {
  it('redirects unauthenticated users to login with redirect target', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).includes('/api/me')) return unauthorized()
        return jsonResponse({ error: { code: 'NOT_FOUND' } }, 404)
      }),
    )

    await testRouter.push('/app/buyer')

    expect(testRouter.currentRoute.value.name).toBe('login')
    expect(testRouter.currentRoute.value.query.redirect).toBe('/app/buyer')
  })

  it('sends users with the wrong role to the 403 page', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          user: {
            id: '11111111-1111-4111-8111-111111111102',
            name: 'Tani Makmur',
            email: 'tani.makmur@demo.panenbridge.id',
            role: 'supplier',
          },
        }),
      ),
    )

    await testRouter.push('/app/buyer')

    expect(testRouter.currentRoute.value.name).toBe('forbidden')
  })

  it('sends authenticated users away from the login page to their role home', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          user: {
            id: '11111111-1111-4111-8111-111111111101',
            name: 'Nusantara Fresh Export',
            email: 'buyer@demo.panenbridge.id',
            role: 'buyer',
          },
        }),
      ),
    )

    await testRouter.push('/login')

    expect(testRouter.currentRoute.value.path).toBe('/app/buyer')
  })

  it('allows the public landing page without a session', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => unauthorized()))

    await testRouter.push('/')

    expect(testRouter.currentRoute.value.name).toBe('landing')
  })
})
