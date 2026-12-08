import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '@/App.vue'
import { createAppRouter } from '.'
import { toolPaths } from './paths'
import { toolRoutes } from './routes'

describe('app router', () => {
  // The build writes one HTML file per entry in toolPaths.
  it('has a route for every path that gets its own html file', () => {
    expect(toolRoutes.map((route) => route.path)).toEqual(Object.values(toolPaths))
  })

  it.each([
    { path: '/', heading: 'Faça as contas antes de decidir.', title: 'Contas Feitas' },
    { path: '/financiamento', heading: 'Financiamento', title: 'Financiamento · Contas Feitas' },
    { path: '/ferias', heading: 'Férias', title: 'Férias · Contas Feitas' },
    {
      path: '/salario-liquido',
      heading: 'Salário líquido',
      title: 'Salário líquido · Contas Feitas',
    },
    {
      path: '/qualquer-coisa',
      heading: 'Página não encontrada',
      title: 'Página não encontrada · Contas Feitas',
    },
  ])('renders the page and sets the tab title for $path', async ({ path, heading, title }) => {
    const router = createAppRouter(createMemoryHistory())

    await router.push(path)
    const wrapper = mount(App, { global: { plugins: [router, createPinia()] } })
    await flushPromises()

    expect(wrapper.get('h1').text()).toBe(heading)
    expect(document.title).toBe(title)
  })
})
