import { describe, expect, it } from 'vitest'
import { toolRoutes } from '@/router/routes'
import { mountWithRouter } from '@/shared/testing/mountWithRouter'
import HomeView from './HomeView.vue'

describe('HomeView', () => {
  it('shows one card per tool route, linking to it', async () => {
    const { wrapper } = await mountWithRouter(HomeView)

    const cards = wrapper.findAll('li')

    expect(cards).toHaveLength(toolRoutes.length)
    toolRoutes.forEach(({ path, meta }, index) => {
      const card = cards[index]!
      expect(card.get('a').text()).toBe(meta.title)
      expect(card.get('a').attributes('href')).toBe(path)
      expect(card.text()).toContain(meta.description)
    })
  })

  it('shows one section of cards per group', async () => {
    const { wrapper } = await mountWithRouter(HomeView)

    const sections = wrapper.findAll('section[aria-labelledby]').map((section) => ({
      title: section.get(`[id="${section.attributes('aria-labelledby')}"]`).text(),
      tools: section.findAll('li a').map((link) => link.text()),
    }))

    expect(sections).toEqual([
      { title: 'Ferramentas', tools: ['Financiamento'] },
      {
        title: 'Férias e 13º',
        tools: ['Férias', '13º salário', 'Melhores datas', 'Seus direitos'],
      },
      { title: 'Emprego', tools: ['Salário líquido'] },
    ])
  })

  it('opens the tool picked on its card', async () => {
    const { router, wrapper } = await mountWithRouter(HomeView)

    // The page is lazy loaded: the navigation only ends after the import does, and how long that
    // takes grows with the page. Wait for the navigation itself, not for a fixed time.
    const navigation = new Promise<void>((resolve) => router.afterEach(() => resolve()))
    await wrapper.get('a[href="/financiamento"]').trigger('click')
    await navigation

    expect(router.currentRoute.value.name).toBe('financing')
  })
})
