import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BaseCard from './BaseCard.vue'

describe('BaseCard', () => {
  it('shows the slot content', () => {
    const wrapper = mount(BaseCard, { slots: { default: '<h2>Tabela Price</h2>' } })

    expect(wrapper.get('h2').text()).toBe('Tabela Price')
  })

  it('passes class and accessibility attributes to its root element', () => {
    const wrapper = mount(BaseCard, {
      attrs: { class: 'min-w-0', role: 'article', 'aria-labelledby': 'title-id' },
    })

    expect(wrapper.classes()).toContain('min-w-0')
    expect(wrapper.attributes('role')).toBe('article')
    expect(wrapper.attributes('aria-labelledby')).toBe('title-id')
  })
})
