import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BaseAccordion from './BaseAccordion.vue'

const ITEMS = [
  { id: 'a', title: 'Primeira pergunta', body: 'Primeira resposta' },
  { id: 'b', title: 'Segunda pergunta', body: 'Segunda resposta' },
]

function mountAccordion() {
  const wrapper = mount(BaseAccordion, {
    props: { items: ITEMS },
    slots: { default: `<template #default="{ item }"><p>{{ item.body }}</p></template>` },
    attachTo: document.body,
  })

  const buttons = () => wrapper.findAll('button')
  const panel = (index: number) =>
    wrapper.get(`[id="${buttons()[index]!.attributes('aria-controls')}"]`)
  const open = async (index: number) => {
    await buttons()[index]!.trigger('click')
    await flushPromises()
  }

  return { wrapper, buttons, panel, open }
}

describe('BaseAccordion', () => {
  it('shows one closed button per item, each inside a heading', async () => {
    const { wrapper, buttons } = mountAccordion()
    await flushPromises()

    expect(wrapper.findAll('h3').map((heading) => heading.text())).toEqual([
      'Primeira pergunta',
      'Segunda pergunta',
    ])
    expect(buttons().map((button) => button.attributes('aria-expanded'))).toEqual([
      'false',
      'false',
    ])
  })

  it('keeps a closed answer in the page, hidden but searchable', async () => {
    const { panel } = mountAccordion()
    await flushPromises()

    expect(panel(0).attributes('hidden')).toBeDefined()
    expect(panel(0).text()).toBe('Primeira resposta')
  })

  it('opens and closes an answer, leaving the others as they were', async () => {
    const { buttons, panel, open } = mountAccordion()

    await open(0)
    await open(1)

    expect(panel(0).attributes('hidden')).toBeUndefined()
    expect(panel(1).attributes('hidden')).toBeUndefined()

    await open(0)

    expect(buttons()[0]!.attributes('aria-expanded')).toBe('false')
    expect(buttons()[1]!.attributes('aria-expanded')).toBe('true')
  })
})
