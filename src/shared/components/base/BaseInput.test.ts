import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseInput from './BaseInput.vue'

const mountInput = (options: { props?: object; attrs?: Record<string, unknown> } = {}) =>
  mount(BaseInput, { ...options, props: { label: 'Prazo', ...options.props } })

// Contract only: these tests must keep passing if the underlying library is replaced.
describe('BaseInput', () => {
  it('links the label to the input', () => {
    const wrapper = mountInput()

    const label = wrapper.get('label')

    expect(label.text()).toBe('Prazo')
    expect(wrapper.get('input').attributes('id')).toBe(label.attributes('for'))
  })

  it('shows the model value and emits what is typed', async () => {
    const wrapper = mountInput({ props: { modelValue: '360' } })
    const input = wrapper.get('input')
    expect(input.element.value).toBe('360')

    await input.setValue('120')

    expect(wrapper.emitted('update:modelValue')).toEqual([['120']])
  })

  it('follows the model when it changes from outside', async () => {
    const wrapper = mountInput({ props: { modelValue: '360' } })

    await wrapper.setProps({ modelValue: '12' })

    expect(wrapper.get('input').element.value).toBe('12')
  })

  it('describes the input with the error message', () => {
    const wrapper = mountInput({ props: { error: 'Informe o prazo.' } })

    const input = wrapper.get('input')
    const message = wrapper.get(`#${input.attributes('aria-describedby')}`)

    expect(input.attributes('aria-invalid')).toBe('true')
    expect(message.text()).toBe('Informe o prazo.')
  })

  it('describes the input with the hint, without marking it invalid', () => {
    const wrapper = mountInput({ props: { hint: '= 30 anos' } })

    const input = wrapper.get('input')
    const message = wrapper.get(`#${input.attributes('aria-describedby')}`)

    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(message.text()).toBe('= 30 anos')
  })

  it('shows the error in place of the hint', () => {
    const wrapper = mountInput({ props: { hint: '= 30 anos', error: 'Informe o prazo.' } })

    expect(wrapper.text()).toContain('Informe o prazo.')
    expect(wrapper.text()).not.toContain('= 30 anos')
  })

  it('renders the addon next to the input', () => {
    const wrapper = mount(BaseInput, {
      props: { label: 'Taxa' },
      slots: { addon: '<button type="button">a.a.</button>' },
    })

    expect(wrapper.get('button').element.parentElement).toBe(
      wrapper.get('input').element.parentElement,
    )
  })

  it('has no invalid state or description without an error or a hint', () => {
    const input = mountInput().get('input')

    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(input.attributes('aria-describedby')).toBeUndefined()
  })

  it('gives each field its own id', () => {
    const wrapper = mount({
      components: { BaseInput },
      template: '<BaseInput label="Valor" /><BaseInput label="Prazo" />',
    })

    const ids = wrapper.findAll('input').map((input) => input.attributes('id'))

    expect(new Set(ids).size).toBe(2)
  })

  it('forwards attributes and listeners to the input, and the class to the field', async () => {
    const onBlur = vi.fn<() => void>()
    const wrapper = mountInput({ attrs: { inputmode: 'numeric', class: 'w-40', onBlur } })
    const input = wrapper.get('input')

    await input.trigger('blur')

    expect(input.attributes('inputmode')).toBe('numeric')
    expect(onBlur).toHaveBeenCalledOnce()
    expect(wrapper.classes()).toContain('w-40')
    expect(input.classes()).not.toContain('w-40')
  })
})
