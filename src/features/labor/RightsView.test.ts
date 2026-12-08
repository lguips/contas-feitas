import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from '@/router'
import { RIGHTS_SECTIONS } from './content/rights'
import RightsView from './RightsView.vue'

const RIGHTS = RIGHTS_SECTIONS.flatMap((section) => section.rights)

async function mountView() {
  const router = createAppRouter(createMemoryHistory())
  await router.push('/seus-direitos')
  const wrapper = mount(RightsView, { global: { plugins: [router] } })
  await flushPromises()

  return { router, wrapper }
}

describe('RightsView', () => {
  it('lists every question under its section', async () => {
    const { wrapper } = await mountView()

    const sections = wrapper.findAll('section').map((section) => ({
      title: section.get('h2').text(),
      questions: section.findAll('h3').length,
    }))

    expect(sections).toEqual([
      { title: 'Férias', questions: 12 },
      { title: '13º salário', questions: 4 },
      { title: 'Salário', questions: 3 },
    ])
  })

  it('takes the reader to the calculator of the answer', async () => {
    const { router, wrapper } = await mountView()

    await wrapper
      .findAll('a')
      .find((link) => link.text() === 'Calcular o 13º')!
      .trigger('click')

    // The calculator's page is loaded on demand.
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/decimo-terceiro'))
  })

  it('backs every answer with an official text', async () => {
    const { wrapper } = await mountView()

    const external = wrapper.findAll('a[href^="http"]').map((link) => link.attributes('href')!)

    expect(RIGHTS.every((right) => right.sources.length > 0)).toBe(true)
    expect(external).toHaveLength(RIGHTS.flatMap((right) => right.sources).length)
    for (const href of external) {
      expect(new URL(href).hostname).toMatch(/\.(gov|jus)\.br$/)
    }
  })

  it('gives each question its own id', () => {
    const ids = RIGHTS.map((right) => right.id)

    expect(new Set(ids).size).toBe(ids.length)
  })
})
