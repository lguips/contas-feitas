import { DOMWrapper, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '@/App.vue'
import { createAppRouter } from '@/router'
import { useNotify } from '@/shared/composables/useNotify'
import { toolRoutes } from '@/router/routes'
import { stubPhoneViewport } from '@/shared/testing/stubPhoneViewport'

async function mountAt(path: string) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  const wrapper = mount(App, {
    attachTo: document.body,
    global: { plugins: [router, createPinia()] },
  })
  await flushPromises()
  return { router, wrapper }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('app layout', () => {
  it('builds the menu from the home page and the tool routes', async () => {
    const { wrapper } = await mountAt('/')

    const links = wrapper.findAll('nav a')

    expect(links.map((link) => link.text())).toEqual([
      'Início',
      ...toolRoutes.map((route) => route.meta.title),
    ])
  })

  it('shows one menu section per group, with the ungrouped tools under Ferramentas', async () => {
    const { wrapper } = await mountAt('/')

    const sections = wrapper.findAll('nav ul').map((list) => ({
      title: wrapper.get(`[id="${list.attributes('aria-labelledby')}"]`).text(),
      links: list.findAll('a').map((link) => link.text()),
    }))

    expect(sections).toEqual([
      { title: 'Ferramentas', links: ['Início', 'Financiamento'] },
      {
        title: 'Férias e 13º',
        links: ['Férias', '13º salário', 'Melhores datas', 'Seus direitos'],
      },
      { title: 'Emprego', links: ['Salário líquido'] },
    ])
  })

  it.each([
    ['/', 'Os cálculos são educativos.'],
    ['/financiamento', 'não substituem a proposta de um banco'],
    ['/ferias', 'não substituem o holerite nem o RH'],
  ])('warns in the footer about what the page at %s cannot replace', async (path, warning) => {
    const { wrapper } = await mountAt(path)

    expect(wrapper.get('footer').text()).toContain(warning)
  })

  it('shows the messages sent through useNotify', async () => {
    await mountAt('/')

    useNotify().success('Link copiado')

    await vi.waitFor(() => expect(document.body.textContent).toContain('Link copiado'))
    expect(document.querySelector('[aria-label^="Avisos"]')).not.toBeNull()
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

describe('focus after navigating', () => {
  it.each([
    { from: '/', to: '/financiamento', heading: 'Financiamento' },
    { from: '/financiamento', to: '/', heading: 'Faça as contas antes de decidir.' },
  ])('moves to the title of $to', async ({ from, to, heading }) => {
    const { router, wrapper } = await mountAt(from)

    await router.push(to)
    await flushPromises()

    expect(document.activeElement).toBe(wrapper.get('h1').element)
    expect(document.activeElement?.textContent?.trim()).toBe(heading)
  })

  it('stays put when only the query changes', async () => {
    const { router, wrapper } = await mountAt('/financiamento')
    const main = wrapper.get('main').element as HTMLElement
    main.focus()

    await router.replace('/financiamento?prazo=12')
    await flushPromises()

    expect(document.activeElement).toBe(main)
  })

  it('stays put on the first load', async () => {
    const router = createAppRouter(createMemoryHistory())
    mount(App, { attachTo: document.body, global: { plugins: [router] } })

    await router.push('/financiamento')
    await flushPromises()

    expect(document.activeElement).toBe(document.body)
  })
})

describe('phone drawer', () => {
  const body = () => new DOMWrapper(document.body)
  const drawer = () => body().find('[role="dialog"]')

  async function openDrawerAt(path: string) {
    stubPhoneViewport()
    const mounted = await mountAt(path)
    const button = mounted.wrapper.get('button[aria-label="Abrir menu"]')
    await button.trigger('click')
    await flushPromises()
    return { ...mounted, button }
  }

  it('opens from the menu button with the tool links', async () => {
    const { button } = await openDrawerAt('/')

    expect(button.attributes('aria-expanded')).toBe('true')
    expect(drawer().findAll('nav a')).toHaveLength(toolRoutes.length + 1)
  })

  it('closes when the route changes and focuses the new title', async () => {
    const { router, wrapper, button } = await openDrawerAt('/')

    // Not a click on the menu: this is what the back button does.
    await router.push('/financiamento')
    await flushPromises()

    expect(drawer().exists()).toBe(false)
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(wrapper.get('header h1').element)
  })

  it('closes when the current page is picked, giving focus back to the button', async () => {
    const { button } = await openDrawerAt('/financiamento')

    await drawer().get('a[href="/financiamento"]').trigger('click')
    await flushPromises()

    expect(drawer().exists()).toBe(false)
    expect(document.activeElement).toBe(button.element)
  })

  it('closes with Escape, giving focus back to the button', async () => {
    const { button } = await openDrawerAt('/')

    await drawer().trigger('keydown', { key: 'Escape' })
    await flushPromises()

    expect(drawer().exists()).toBe(false)
    expect(document.activeElement).toBe(button.element)
  })
})
