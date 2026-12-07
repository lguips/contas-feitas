import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, type Pinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from '@/router'
import { QUERY_SYNC_DELAY_MS } from '@/shared/composables/useQuerySync'
import { useWorkerProfileStore } from './stores/workerProfile'
import VacationPlannerView from './VacationPlannerView.vue'
import VacationView from './VacationView.vue'

const LINK = '/calendario-de-ferias?ano=2027&periodos=14,8,8'

async function mountView(path = LINK, pinia: Pinia = createPinia()) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  const wrapper = mount(VacationPlannerView, { global: { plugins: [router, pinia] } })
  await flushPromises()

  const clean = (text: string) => text.replace(/\s+/g, ' ')
  const region = (name: string) => wrapper.get(`[aria-label="${name}"]`)
  const suggestions = () => clean(region('Sugestões').text())
  const cards = () => region('Sugestões').findAll('button[aria-pressed]')
  const button = (text: string) =>
    wrapper.findAll('button').find((candidate) => candidate.text() === text)!
  const toggle = () => wrapper.get('[role="switch"]')
  // O texto de cada mês do ano, que é o que um leitor de tela recebe.
  const month = (name: string) =>
    wrapper.get(`[aria-label^="${name} de "]`).attributes('aria-label')
  const input = (label: string) => {
    const id = wrapper
      .findAll('label')
      .find((candidate) => candidate.text() === label)!
      .attributes('for')

    return wrapper.get<HTMLInputElement>(`#${id}`)
  }

  return { router, wrapper, pinia, suggestions, cards, button, toggle, month, input }
}

describe('VacationPlannerView', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 7))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('lists the best three combinations and draws the first in the year', async () => {
    const { suggestions, cards, month } = await mountView()

    expect(cards().map((card) => card.attributes('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
    ])
    // O 04/01 fica de fora: está dentro dos 30 dias de aviso contados de 07/12/2026.
    expect(suggestions()).toContain('Só entram inícios a partir de 06/01')
    expect(suggestions()).toContain('30 dias viram')
    expect(suggestions()).not.toContain('04/01 a')
    expect(month('Janeiro')).toContain('1: Feriado: Confraternização Universal')
  })

  it('draws the suggestion that is picked', async () => {
    const { wrapper, cards } = await mountView()
    const vacationDays = () =>
      wrapper
        .findAll('[title="Férias."]')
        .map(
          (day) => `${day.element.closest('li')!.querySelector('h3')!.textContent} ${day.text()}`,
        )
    const first = vacationDays()

    await cards()[1]!.trigger('click')

    expect(cards()[1]!.attributes('aria-pressed')).toBe('true')
    expect(vacationDays()).not.toEqual(first)
  })

  it('shows the other combinations on request', async () => {
    const { cards, button } = await mountView()

    await button('Ver mais 7 opções').trigger('click')

    expect(cards()).toHaveLength(10)
  })

  it('counts the optional days and warns about Ash Wednesday', async () => {
    const { wrapper, suggestions, toggle } = await mountView('/calendario-de-ferias?ano=2027')
    expect(wrapper.text()).not.toContain('Quarta-feira de Cinzas conta')

    await toggle().trigger('click')

    expect(wrapper.text()).toContain('Quarta-feira de Cinzas conta como folga o dia inteiro')
    // 30 dias a partir de 11/02, emendando o Carnaval.
    expect(suggestions()).toContain('30 dias viram 37 de descanso')
    expect(suggestions()).toContain('11/02 a 12/03')
  })

  it('splits the days into the periods chosen', async () => {
    const { suggestions, button, input } = await mountView()

    await input('Dias de férias').setValue('18')

    expect(button('18')).toBeDefined()
    expect(suggestions()).toContain('18 dias viram')
    expect(suggestions()).toContain('· 18 dias')
  })

  it('adds and removes a local holiday', async () => {
    const { wrapper, button, input, month } = await mountView()

    await input('Feriado da minha cidade').setValue('2027-07-09')
    expect(month('Julho')).not.toContain('Feriado local')
    await button('Adicionar data').trigger('click')

    expect(month('Julho')).toContain('Feriado local')

    await wrapper.get('[aria-label="Remover o feriado de 09/07/2027"]').trigger('click')

    expect(month('Julho')).not.toContain('Feriado local')
  })

  it('lists the holidays of a link in date order', async () => {
    const { wrapper } = await mountView(`${LINK}&feriados=2027-07-09,2027-01-25`)

    const list = wrapper.get('[aria-label="Feriados adicionados"]')

    expect(list.findAll('button').map((item) => item.text())).toEqual(['25/01/2027', '09/07/2027'])
  })

  it('refuses a holiday out of the years searched', async () => {
    const { wrapper, button, input } = await mountView()

    await input('Feriado da minha cidade').setValue('2030-07-09')
    await button('Adicionar data').trigger('click')

    expect(wrapper.text()).toContain('Os feriados locais precisam ser de 2027 ou 2028.')
  })

  it('says why a year that is over has no suggestion', async () => {
    const { suggestions, cards } = await mountView('/calendario-de-ferias?ano=2026')

    expect(cards()).toHaveLength(0)
    expect(suggestions()).toContain('Não dá mais para marcar férias em 2026')
  })

  it('keeps the last suggestions while the days off leave no start', async () => {
    const { wrapper, suggestions } = await mountView('/calendario-de-ferias?ano=2027&folgas=')
    const toggleDay = (day: string) => wrapper.get(`button[aria-label="${day}"]`).trigger('click')
    for (const day of ['Segunda', 'Terça', 'Quarta']) await toggleDay(day)
    const before = suggestions()

    // Com a quinta também de folga, não sobra início possível.
    await toggleDay('Quinta')

    expect(wrapper.text()).toContain('não sobra um dia em que as férias possam começar')
    expect(suggestions()).toBe(before)
  })

  it('opens a period on the vacation page, with the same salary', async () => {
    const pinia = createPinia()
    useWorkerProfileStore(pinia).update({ salaryCents: 700_000 })
    const { router, wrapper } = await mountView(LINK, pinia)
    const link = wrapper.get('a[aria-label^="Calcular as férias que começam em"]')
    const href = link.attributes('href')!

    await router.push(href)
    const vacation = mount(VacationView, { global: { plugins: [router, pinia] } })
    await flushPromises()

    expect(href).toMatch(/^\/ferias\?repouso=dom&folgas=sab&inicio=2027-\d\d-\d\d&dias=\d+$/)
    const start = link.attributes('aria-label')!.slice(-5)
    expect(vacation.get('[aria-label="Calendário"]').text()).toMatch(
      new RegExp(`Primeiro dia[^,]+, ${start}`),
    )
    expect(useWorkerProfileStore(pinia).profile.salaryCents).toBe(700_000)
  })

  it('shares the days off with the other pages', async () => {
    const { wrapper, pinia } = await mountView()

    await wrapper.get('button[aria-label="Segunda"]').trigger('click')

    expect(useWorkerProfileStore(pinia).profile.workWeek.otherDaysOff).toEqual([1, 6])
  })

  it('writes the choices to the address', async () => {
    const { router, toggle } = await mountView()

    await toggle().trigger('click')
    await new Promise((resolve) => setTimeout(resolve, QUERY_SYNC_DELAY_MS + 50))

    expect(router.currentRoute.value.query).toMatchObject({
      ano: '2027',
      periodos: '14,8,8',
      facultativos: '1',
    })
  })
})
