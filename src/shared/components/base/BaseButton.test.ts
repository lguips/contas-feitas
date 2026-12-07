import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseButton from './BaseButton.vue'

// Contract only: these tests must keep passing if the underlying library is replaced.
describe('BaseButton', () => {
  it('renders a native button with the slot content', () => {
    const wrapper = mount(BaseButton, { slots: { default: 'Simular' } })

    expect(wrapper.element.tagName).toBe('BUTTON')
    expect(wrapper.text()).toBe('Simular')
  })

  it('does not submit forms unless asked to', () => {
    expect(mount(BaseButton).attributes('type')).toBe('button')
    expect(mount(BaseButton, { props: { type: 'submit' } }).attributes('type')).toBe('submit')
  })

  it('forwards clicks, attributes and classes to the button', async () => {
    const onClick = vi.fn<() => void>()
    const wrapper = mount(BaseButton, {
      attrs: { onClick, class: 'w-full', 'aria-label': 'Copiar link' },
    })

    await wrapper.trigger('click')

    expect(onClick).toHaveBeenCalledOnce()
    expect(wrapper.classes()).toContain('w-full')
    expect(wrapper.attributes('aria-label')).toBe('Copiar link')
  })

  it('does not fire clicks while disabled', async () => {
    const onClick = vi.fn<() => void>()
    const wrapper = mount(BaseButton, { attrs: { onClick, disabled: true } })

    await wrapper.trigger('click')

    expect(onClick).not.toHaveBeenCalled()
  })

  it('looks different in each variant', () => {
    const looks = (['primary', 'secondary', 'ghost'] as const).map((variant) =>
      mount(BaseButton, { props: { variant } }).attributes('class'),
    )

    expect(new Set(looks).size).toBe(3)
  })

  it('looks different in each size', () => {
    const small = mount(BaseButton, { props: { size: 'sm' } })
    const medium = mount(BaseButton, { props: { size: 'md' } })

    expect(small.attributes('class')).not.toBe(medium.attributes('class'))
  })
})
