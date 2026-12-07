import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseSelect from './BaseSelect.vue'

const options = [
  { value: '0', label: 'Domingo' },
  { value: '1', label: 'Segunda' },
]

const mountSelect = () =>
  mount(BaseSelect, { props: { label: 'Repouso', options, modelValue: '0' } })

// Contract only: these tests must keep passing if the underlying library is replaced.
describe('BaseSelect', () => {
  it('is a labelled select with one option per choice', () => {
    const wrapper = mountSelect()

    expect(wrapper.get('label').attributes('for')).toBe(wrapper.get('select').attributes('id'))
    expect(wrapper.findAll('option').map((option) => option.text())).toEqual(['Domingo', 'Segunda'])
  })

  it('shows the option of the model', async () => {
    const wrapper = mountSelect()
    expect(wrapper.get('select').element.value).toBe('0')

    await wrapper.setProps({ modelValue: '1' })

    expect(wrapper.get('select').element.value).toBe('1')
  })

  it('emits the value of the chosen option', async () => {
    const wrapper = mountSelect()

    await wrapper.get('select').setValue('1')

    expect(wrapper.emitted('update:modelValue')).toEqual([['1']])
  })
})
