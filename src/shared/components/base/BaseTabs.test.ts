import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import BaseTabs from './BaseTabs.vue'

const tabs = [
  { value: 'price', label: 'Price' },
  { value: 'sac', label: 'SAC' },
]

const mountTabs = () =>
  mount(BaseTabs, {
    props: { label: 'Sistema', tabs, modelValue: 'price' },
    slots: { heading: '<h2>Parcelas</h2>', price: 'Price content', sac: 'SAC content' },
  })

const selected = (wrapper: ReturnType<typeof mountTabs>) =>
  wrapper.findAll('[role="tab"]').map((tab) => tab.attributes('aria-selected'))

// Contract only: these tests must keep passing if the underlying library is replaced.
describe('BaseTabs', () => {
  it('is a named tab list with one tab per option, beside the heading', () => {
    const wrapper = mountTabs()

    expect(wrapper.get('[role="tablist"]').attributes('aria-label')).toBe('Sistema')
    expect(wrapper.findAll('[role="tab"]').map((tab) => tab.text())).toEqual(['Price', 'SAC'])
    expect(wrapper.get('h2').text()).toBe('Parcelas')
  })

  it('shows only the slot of the selected tab', async () => {
    const wrapper = mountTabs()
    expect(selected(wrapper)).toEqual(['true', 'false'])
    expect(wrapper.text()).toContain('Price content')
    expect(wrapper.text()).not.toContain('SAC content')

    await wrapper.setProps({ modelValue: 'sac' })
    // The panels swap one tick after the tabs.
    await flushPromises()

    expect(selected(wrapper)).toEqual(['false', 'true'])
    expect(wrapper.get('[role="tabpanel"]:not([hidden])').text()).toBe('SAC content')
  })

  it('emits the value of the chosen tab', async () => {
    const wrapper = mountTabs()

    await wrapper.findAll('[role="tab"]')[1]!.trigger('mousedown', { button: 0 })

    expect(wrapper.emitted('update:modelValue')).toEqual([['sac']])
  })
})
