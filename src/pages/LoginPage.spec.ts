/** Test halaman login: akun demo, redirect per role, dan pesan error. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import LoginPage from './LoginPage.vue'
import { createAppRouter } from '../router'

// bikin Response palsu buat mock fetch.
function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const buyer = {
  id: '11111111-1111-4111-8111-111111111101',
  name: 'Nusantara Fresh Export',
  email: 'buyer@demo.panenbridge.id',
  role: 'buyer' as const,
}

let pinia: ReturnType<typeof createPinia>
let testRouter: ReturnType<typeof createAppRouter>

// tiap test: pinia + router baru, fetch di-stub.
beforeEach(async () => {
  pinia = createPinia()
  setActivePinia(pinia)
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/api/auth/login')) return jsonResponse({ user: buyer })
      if (url.includes('/api/me')) {
        return jsonResponse({ error: { code: 'UNAUTHORIZED', message: 'Belum masuk.' } }, 401)
      }
      return jsonResponse({ error: { code: 'NOT_FOUND' } }, 404)
    }),
  )
  testRouter = createAppRouter(createMemoryHistory())
  await testRouter.push('/login')
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('LoginPage', () => {
  it('shows the demo accounts and form', () => {
    const wrapper = mount(LoginPage, { global: { plugins: [pinia, testRouter] } })

    expect(wrapper.find('[aria-label="Akun demo"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('buyer@demo.panenbridge.id')
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('logs in and redirects to the role dashboard', async () => {
    const wrapper = mount(LoginPage, { global: { plugins: [pinia, testRouter] } })

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    await vi.waitFor(() => {
      expect(testRouter.currentRoute.value.path).toBe('/app/buyer')
    })
  })

  it('shows an error message when the API rejects the credentials', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/api/auth/login')) {
          return jsonResponse(
            { error: { code: 'INVALID_CREDENTIALS', message: 'Email atau password tidak cocok.' } },
            401,
          )
        }
        return jsonResponse({ error: { code: 'UNAUTHORIZED' } }, 401)
      }),
    )

    const wrapper = mount(LoginPage, { global: { plugins: [pinia, testRouter] } })
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Email atau password tidak cocok.')
    expect(testRouter.currentRoute.value.path).toBe('/login')
  })
})
