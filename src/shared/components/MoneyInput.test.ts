import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { formatBRL } from '@/shared/core/money'
import MoneyInput from './MoneyInput.vue'

// Wired like a real `v-model`: what the field emits comes back as the prop.
function mountMoney(cents: number, error?: string) {
  const wrapper = mount(MoneyInput, {
    props: {
      label: 'Valor financiado',
      error,
      modelValue: cents,
      'onUpdate:modelValue': (value: number) => wrapper.setProps({ modelValue: value }),
    },
  })
  const input = wrapper.get('input')
  const lastCents = () => wrapper.emitted<[number]>('update:modelValue')?.slice(-1)[0]?.[0]

  return { wrapper, input, lastCents }
}

describe('MoneyInput', () => {
  it('shows the cents formatted as reais and asks for the decimal keyboard', () => {
    const { input } = mountMoney(30_000_000)

    expect(input.element.value).toBe(formatBRL(30_000_000))
    expect(input.attributes('inputmode')).toBe('decimal')
  })

  it.each([
    ['1000', 100_000],
    ['1000,5', 100_050],
    ['1.234,56', 123_456],
    ['1000,', 100_000],
  ])('reads "%s" as %i cents without rewriting the text', async (typed, cents) => {
    const { input, lastCents } = mountMoney(0)

    await input.setValue(typed)

    expect(lastCents()).toBe(cents)
    expect(input.element.value).toBe(typed)
  })

  it('formats the amount when the field is left', async () => {
    const { input } = mountMoney(0)
    await input.setValue('1000,5')

    await input.trigger('blur')

    expect(input.element.value).toBe(formatBRL(100_050))
  })

  it('emits NaN for an empty field and leaves the message to the parent', async () => {
    const { wrapper, input, lastCents } = mountMoney(100_000, 'Informe o valor financiado.')

    await input.setValue('')
    await input.trigger('blur')

    expect(lastCents()).toBeNaN()
    expect(input.element.value).toBe('')
    expect(wrapper.text()).toContain('Informe o valor financiado.')
  })

  it('keeps unreadable text and explains the format', async () => {
    const { wrapper, input, lastCents } = mountMoney(100_000, 'Informe o valor financiado.')

    await input.setValue('mil')
    await input.trigger('blur')

    expect(lastCents()).toBeNaN()
    expect(input.element.value).toBe('mil')
    expect(wrapper.text()).toContain('Digite o valor no formato 1.234,56.')
    expect(wrapper.text()).not.toContain('Informe o valor financiado.')
    expect(input.attributes('aria-invalid')).toBe('true')
  })

  it('rewrites the text when the amount changes from outside', async () => {
    const { wrapper, input } = mountMoney(100_000)

    await wrapper.setProps({ modelValue: 250_000 })

    expect(input.element.value).toBe(formatBRL(250_000))
  })
})
