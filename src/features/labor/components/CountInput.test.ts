import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import CountInput from './CountInput.vue'

const mountInput = () => mount(CountInput, { props: { label: 'Dependentes', modelValue: 2 } })

describe('CountInput', () => {
  it.each([
    ['3', 3],
    ['', NaN],
    ['1,5', NaN],
  ])('reads %o as %o', async (text, count) => {
    const wrapper = mountInput()

    await wrapper.get('input').setValue(text)

    expect(wrapper.emitted('update:modelValue')).toEqual([[count]])
  })

  it('explains what it cannot read, keeping the text', async () => {
    const wrapper = mountInput()

    await wrapper.get('input').setValue('1,5')
    await wrapper.setProps({ modelValue: NaN })

    expect(wrapper.text()).toContain('Digite um número inteiro')
    expect(wrapper.get('input').element.value).toBe('1,5')
  })

  it('rewrites the text when the number changes from outside', async () => {
    const wrapper = mountInput()

    await wrapper.setProps({ modelValue: 20 })

    expect(wrapper.get('input').element.value).toBe('20')
  })
})
