import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '@/App.vue'
import { createAppRouter } from '@/router'
import { toolRoutes } from '@/router/routes'

async function mountAt(path: string) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  const wrapper = mount(App, { attachTo: document.body, global: { plugins: [router] } })
  await flushPromises()
  return { router, wrapper }
}

describe('app layout', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('builds the menu from the home page and the tool routes', async () => {
    const { wrapper } = await mountAt('/')

    const links = wrapper.findAll('nav a')

    expect(links.map((link) => link.text())).toEqual([
      'Início',
      ...toolRoutes.map((route) => route.meta.title),
    ])
  })

  it('navigates from the menu, moving aria-current and the page title', async () => {
    const { router, wrapper } = await mountAt('/')
    const [home, financing] = wrapper.findAll('nav a')
    expect(home!.attributes('aria-current')).toBe('page')

    await financing!.trigger('click')
    // The page is lazy loaded: the navigation only ends after the import does.
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/financiamento'))

    expect(financing!.attributes('aria-current')).toBe('page')
    expect(home!.attributes('aria-current')).toBeUndefined()
    expect(wrapper.get('header h1').text()).toBe('Financiamento')
  })

  it('leaves the heading to the page when the route has no title', async () => {
    const { wrapper } = await mountAt('/')

    expect(wrapper.find('header h1').exists()).toBe(false)
    expect(wrapper.findAll('h1')).toHaveLength(1)
  })

  it('skips to the content without changing the address', async () => {
    const { router, wrapper } = await mountAt('/financiamento?prazo=12')

    await wrapper.get('a[href="#conteudo"]').trigger('click')

    expect(document.activeElement).toBe(wrapper.get('main').element)
    expect(router.currentRoute.value.fullPath).toBe('/financiamento?prazo=12')
  })

  it('shows the legal notice in the footer', async () => {
    const { wrapper } = await mountAt('/')

    expect(wrapper.get('footer').text()).toContain('Os cálculos são educativos')
  })
})
