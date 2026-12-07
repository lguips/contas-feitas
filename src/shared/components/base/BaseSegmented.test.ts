import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseSegmented from './BaseSegmented.vue'

const options = [
  { value: 'yearly', label: 'a.a.' },
  { value: 'monthly', label: 'a.m.' },
]

const mountSegmented = () =>
  mount(BaseSegmented, { props: { label: 'Unidade da taxa', options, modelValue: 'yearly' } })

const pressed = (wrapper: ReturnType<typeof mountSegmented>) =>
  wrapper.findAll('button').map((button) => button.attributes('aria-pressed'))

// Contract only: these tests must keep passing if the underlying library is replaced.
describe('BaseSegmented', () => {
  it('is a named group with one button per option', () => {
    const wrapper = mountSegmented()

    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('Unidade da taxa')
    expect(wrapper.findAll('button').map((button) => button.text())).toEqual(['a.a.', 'a.m.'])
  })

  it('marks the option of the model as pressed', async () => {
    const wrapper = mountSegmented()
    expect(pressed(wrapper)).toEqual(['true', 'false'])

    await wrapper.setProps({ modelValue: 'monthly' })

    expect(pressed(wrapper)).toEqual(['false', 'true'])
  })

  it('emits the value of the clicked option', async () => {
    const wrapper = mountSegmented()

    await wrapper.findAll('button')[1]!.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['monthly']])
  })

  it('lays the options out in two columns when asked', async () => {
    const wrapper = mountSegmented()
    expect(wrapper.get('[role="group"]').classes()).not.toContain('grid-cols-2')

    await wrapper.setProps({ columns: 2 })

    expect(wrapper.get('[role="group"]').classes()).toContain('grid-cols-2')
  })

  it('keeps the selection when the active option is clicked again', async () => {
    const wrapper = mountSegmented()

    await wrapper.findAll('button')[0]!.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(pressed(wrapper)).toEqual(['true', 'false'])
  })
})
