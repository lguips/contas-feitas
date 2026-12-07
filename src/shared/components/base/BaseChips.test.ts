import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseChips from './BaseChips.vue'

const options = [
  { value: 0, label: 'D', name: 'Domingo', disabled: true },
  { value: 1, label: 'S', name: 'Segunda' },
  { value: 6, label: 'S', name: 'Sábado' },
]

const mountChips = (props: { error?: string; hint?: string } = {}) =>
  mount(BaseChips, { props: { label: 'Folgas', options, modelValue: [6], ...props } })

const chip = (wrapper: ReturnType<typeof mountChips>, name: string) =>
  wrapper.get(`button[aria-label="${name}"]`)

// Contract only: these tests must keep passing if the underlying library is replaced.
describe('BaseChips', () => {
  it('is a named group of toggle buttons, read by their full names', () => {
    const wrapper = mountChips()

    const group = wrapper.get('[role="group"]')

    expect(wrapper.get(`[id="${group.attributes('aria-labelledby')}"]`).text()).toBe('Folgas')
    expect(wrapper.findAll('button').map((button) => button.text())).toEqual(['D', 'S', 'S'])
    expect(chip(wrapper, 'Sábado').attributes('aria-pressed')).toBe('true')
    expect(chip(wrapper, 'Segunda').attributes('aria-pressed')).toBe('false')
    expect(chip(wrapper, 'Domingo').attributes()).toHaveProperty('disabled')
  })

  it('adds the tapped option, keeping the order of the options', async () => {
    const wrapper = mountChips()

    await chip(wrapper, 'Segunda').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[[1, 6]]])
  })

  it('lets the last option be turned off', async () => {
    const wrapper = mountChips()

    await chip(wrapper, 'Sábado').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[[]]])
  })

  it('ties the hint to the group, giving its place to an error', async () => {
    const wrapper = mountChips({ hint: 'Marque quantos quiser.' })
    const described = () =>
      wrapper.get(`[id="${wrapper.get('[role="group"]').attributes('aria-describedby')}"]`).text()
    expect(described()).toBe('Marque quantos quiser.')

    await wrapper.setProps({ error: 'Escolha menos folgas.' })

    expect(described()).toBe('Escolha menos folgas.')
    expect(wrapper.text()).not.toContain('Marque quantos quiser.')
  })

  it('ties the error to the group', () => {
    const wrapper = mountChips({ error: 'Escolha menos folgas.' })

    const errorId = wrapper.get('[role="group"]').attributes('aria-describedby')

    expect(wrapper.get(`[id="${errorId}"]`).text()).toBe('Escolha menos folgas.')
  })
})
