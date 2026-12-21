import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import LandingPage from './LandingPage.vue'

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
    expect(headings[0]?.text()).toContain('Gabungkan pasokan dari banyak pemasok lokal')
  })

  it('renders all landing sections', () => {
    const wrapper = mountPage()
    const ids = [
      'top',
      'problem',
      'ecosystem',
      'how-it-works',
      'preview',
      'audiences',
      'trust',
      'commodities',
      'faq',
      'join',
      'contact',
    ]

    for (const id of ids) {
      expect(wrapper.find(`#${id}`).exists(), `section #${id} missing`).toBe(true)
    }
    expect(wrapper.find('header').exists()).toBe(true)
  })

  it('keeps committed, received and QC-passed as separate labels', () => {
    const wrapper = mountPage()
    const text = wrapper.text()

    expect(text).toContain('Committed')
    expect(text).toContain('Received')
    expect(text).toContain('QC-Passed')
    expect(text).toContain('2.000 kg')
    expect(text).toContain('1.820 kg')
  })

  it('labels demo data everywhere it appears', () => {
    const wrapper = mountPage()
    expect(wrapper.text()).toContain('Pratinjau ilustratif — data demo')
  })

  it('renders the FAQ accordion and the join form', () => {
    const wrapper = mountPage()

    expect(wrapper.findAll('[aria-controls^="faq-panel-"]')).toHaveLength(9)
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
