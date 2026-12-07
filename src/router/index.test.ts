import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '@/App.vue'
import { createAppRouter } from '.'

describe('app router', () => {
  it.each([
    { path: '/', heading: 'Faça as contas antes de decidir.', title: 'Contas Feitas' },
    { path: '/financiamento', heading: 'Financiamento', title: 'Financiamento · Contas Feitas' },
    {
      path: '/qualquer-coisa',
      heading: 'Página não encontrada',
      title: 'Página não encontrada · Contas Feitas',
    },
  ])('renders the page and sets the tab title for $path', async ({ path, heading, title }) => {
    const router = createAppRouter(createMemoryHistory())

    await router.push(path)
    const wrapper = mount(App, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.get('h1').text()).toBe(heading)
    expect(document.title).toBe(title)
  })
})
