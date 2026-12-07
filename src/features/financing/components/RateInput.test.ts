import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import type { RateUnit } from '../core/types'
import RateInput from './RateInput.vue'

function mountRate(props: { modelValue?: number; unit?: RateUnit; error?: string } = {}) {
  const wrapper = mount(RateInput, {
    props: {
      modelValue: 0.105,
      unit: 'yearly' as RateUnit,
      'onUpdate:modelValue': (modelValue: number) => wrapper.setProps({ modelValue }),
      'onUpdate:unit': (unit: RateUnit) => wrapper.setProps({ unit }),
      ...props,
    },
  })

  return wrapper
}

const description = (wrapper: ReturnType<typeof mountRate>) => {
  const id = wrapper.get('input').attributes('aria-describedby')

  return id ? wrapper.get(`#${id}`).text() : undefined
}

const lastRate = (wrapper: ReturnType<typeof mountRate>) =>
  wrapper.emitted('update:modelValue')?.slice(-1)[0]?.[0]

describe('RateInput', () => {
  it('shows the rate as a percentage with the monthly equivalent', () => {
    const wrapper = mountRate()

    expect(wrapper.get('input').element.value).toBe('10,5')
    expect(wrapper.get('input').attributes('inputmode')).toBe('decimal')
    expect(description(wrapper)).toBe('Equivale a 0,8355% a.m.')
  })

  it('emits the typed percentage as a decimal rate', async () => {
    const wrapper = mountRate()

    await wrapper.get('input').setValue('12,5')

    expect(lastRate(wrapper)).toBe(0.125)
  })

  it('keeps the typed number when the unit changes, and shows the yearly equivalent', async () => {
    const wrapper = mountRate({ modelValue: 0.01 })
    const monthly = wrapper.findAll('button').find((button) => button.text() === 'a.m.')!

    await monthly.trigger('click')

    expect(wrapper.emitted('update:unit')).toEqual([['monthly']])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.get('input').element.value).toBe('1')
    expect(description(wrapper)).toBe('Equivale a 12,6825% a.a.')
  })

  it('does not rewrite the text while typing, only on blur', async () => {
    const wrapper = mountRate()
    const input = wrapper.get('input')

    await input.setValue('9.50')
    expect(input.element.value).toBe('9.50')

    await input.trigger('blur')

    expect(input.element.value).toBe('9,5')
  })

  it('holds no rate and shows no equivalent when empty', async () => {
    const wrapper = mountRate()

    await wrapper.get('input').setValue('')

    expect(lastRate(wrapper)).toBeNaN()
    expect(description(wrapper)).toBeUndefined()
  })

  it('explains unreadable text and keeps it for the person to fix', async () => {
    const wrapper = mountRate()
    const input = wrapper.get('input')

    await input.setValue('abc')
    await input.trigger('blur')

    expect(input.element.value).toBe('abc')
    expect(lastRate(wrapper)).toBeNaN()
    expect(description(wrapper)).toBe('Digite a taxa em números, como 10,5.')
  })

  it('shows the validation error instead of the equivalent', () => {
    const wrapper = mountRate({ modelValue: 0.9, error: 'A taxa é alta demais.' })

    expect(wrapper.get('input').attributes('aria-invalid')).toBe('true')
    expect(description(wrapper)).toBe('A taxa é alta demais.')
  })

  it('rewrites the text when the rate changes from outside', async () => {
    const wrapper = mountRate()

    await wrapper.setProps({ modelValue: 0.12 })

    expect(wrapper.get('input').element.value).toBe('12')
  })
})
