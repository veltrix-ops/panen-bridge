/* Smoke test landing page: headline, semua section, FAQ, form join, dan link demo. */
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import LandingPage from './LandingPage.vue'

/* RouterLink di-stub karena test tidak pasang router */
function mountPage() {
  return mount(LandingPage, {
    attachTo: document.body,
    global: {
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  })
}

describe('landing page smoke test', () => {
  it('renders one h1 with the benefit-led headline', () => {
    const wrapper = mountPage()
    const headings = wrapper.findAll('h1')

    expect(headings).toHaveLength(1)
    expect(headings[0]?.text()).toContain('Menjembatani Panen Lokal')
  })

  it('renders all landing sections', () => {
    const wrapper = mountPage()
    const ids = [
      'top',
      'problem',
      'ecosystem',
      'how-it-works',
      'audiences',
      'faq',
      'join',
      'contact',
    ]

    for (const id of ids) {
      expect(wrapper.find(`#${id}`).exists(), `section #${id} missing`).toBe(true)
    }
    expect(wrapper.find('header').exists()).toBe(true)
  })

  it('mentions demo data in the page copy', () => {
    const wrapper = mountPage()
    expect(wrapper.text()).toContain('data demo')
  })

  it('renders the FAQ accordion and the join form', () => {
    const wrapper = mountPage()

    expect(wrapper.findAll('[aria-controls^="faq-panel-"]')).toHaveLength(5)
    expect(wrapper.find('form[aria-label]').exists()).toBe(true)
    expect(wrapper.findAll('input[name]').length).toBeGreaterThanOrEqual(5)
    expect(wrapper.find('button[type="submit"]').exists()).toBe(true)
  })

  it('preselects a role when an audience CTA is used', async () => {
    const { joinIntent } = await import('../lib/joinIntent')
    joinIntent.role = 'partner'

    const wrapper = mountPage()
    await wrapper.vm.$nextTick()

    const checked = wrapper.find('input[name="role"]:checked')
    expect(checked.exists()).toBe(true)
    expect((checked.element as HTMLInputElement).value).toBe('partner')
  })

  it('links to the demo login', () => {
    const wrapper = mountPage()
    const loginLink = wrapper.findAll('a').find((link) => link.text().includes('Masuk demo'))
    expect(loginLink).toBeDefined()
  })
})
