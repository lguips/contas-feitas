import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseSwitch from './BaseSwitch.vue'

const mountSwitch = (props: { disabled?: boolean } = {}) =>
  mount(BaseSwitch, {
    props: { label: 'Vender 10 dias', hint: 'Abono pecuniário', modelValue: false, ...props },
  })

// Contract only: these tests must keep passing if the underlying library is replaced.
describe('BaseSwitch', () => {
  it('is a switch named by its label and described by its hint', async () => {
    const wrapper = mountSwitch()
    const control = wrapper.get('[role="switch"]')
    const textOf = (attribute: string) =>
      wrapper.get(`[id="${control.attributes(attribute)}"]`).text()

    expect(textOf('aria-labelledby')).toBe('Vender 10 dias')
    expect(textOf('aria-describedby')).toBe('Abono pecuniário')
    expect(control.attributes('aria-checked')).toBe('false')

    await wrapper.setProps({ modelValue: true })

    expect(control.attributes('aria-checked')).toBe('true')
  })

  it('flips the model when clicked', async () => {
    const wrapper = mountSwitch()

    await wrapper.get('[role="switch"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
  })

  it('does nothing while disabled', async () => {
    const wrapper = mountSwitch({ disabled: true })

    await wrapper.get('[role="switch"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})
