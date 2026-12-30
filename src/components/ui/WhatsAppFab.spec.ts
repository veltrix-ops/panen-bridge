/** Smoke test tombol WhatsApp melayang. */
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import WhatsAppFab from './WhatsAppFab.vue'

describe('WhatsAppFab', () => {
  it('stays floating', () => {
    const wrapper = mount(WhatsAppFab)

    expect(wrapper.find('a').classes()).toContain('fixed')
  })
})
