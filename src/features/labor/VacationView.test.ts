import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, type Pinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from '@/router'
import { QUERY_SYNC_DELAY_MS } from '@/shared/composables/useQuerySync'
import { useWorkerProfileStore } from './stores/workerProfile'
import VacationView from './VacationView.vue'

// Nove dias a partir de segunda, 03/05/2027: o caso V3 da tabela de referência.
const LINK = '/ferias?salario=5000&inicio=2027-05-03&dias=9'

async function mountView(path = LINK, pinia: Pinia = createPinia()) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  const wrapper = mount(VacationView, { global: { plugins: [router, pinia] } })
  await flushPromises()

  // Intl puts a non-breaking space after "R$".
  const clean = (text: string) => text.replace(/\s+/g, ' ')
  const region = (name: string) => clean(wrapper.get(`[aria-label="${name}"]`).text())
  const field = (label: string) => {
    const id = wrapper
      .findAll('label')
      .find((candidate) => candidate.text() === label)!
      .attributes('for')

    return wrapper.get<HTMLInputElement>(`#${id}`)
  }
  const toggle = (label: string) =>
    wrapper.findAll('[role="switch"]').find((control) => control.text().startsWith(label))!
  const tapDay = (day: string) => wrapper.get(`button[aria-label*=", ${day} de "]`).trigger('click')
  const answer = () => wrapper.get('p[aria-live="polite"].rounded-lg').text()

  return {
    router,
    wrapper,
    pinia,
    field,
    toggle,
    tapDay,
    answer,
    highlight: () => region('Quanto você recebe'),
    calendar: () => region('Calendário'),
    timeline: () => region('Linha do tempo do dinheiro'),
  }
}

describe('VacationView', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 7))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('shows how much is paid, when, and the dates of the vacation', async () => {
    const { highlight, calendar } = await mountView()

    expect(highlight()).toContain('R$ 1.844,31')
    expect(highlight()).toContain('até sexta, 30/04')
    expect(calendar()).toContain('Primeiro diaseg, 03/05')
    expect(calendar()).toContain('Último diater, 11/05')
    expect(calendar()).toContain('Volta ao trabalhoqua, 12/05')
    expect(calendar()).toContain('Como cai em feriado e sábado')
  })

  it('lays out the receipt and the smaller salary of the month', async () => {
    const { timeline } = await mountView()

    expect(timeline()).toContain('Férias (9 dias)R$ 1.500,001/3 de fériasR$ 500,00')
    expect(timeline()).toContain('INSS− R$ 155,69')
    expect(timeline()).toContain('Salário de maio · só os dias trabalhados')
    expect(timeline()).toContain('Salário (22 de 31 dias)R$ 3.548,39')
    expect(timeline()).toContain('Você recebeR$ 3.125,79')
    expect(timeline()).toContain('A média de adicionais não entra nesse salário.')
    expect(timeline()).toContain('tabelas de INSS e IR de 2026')
  })

  it('starts 30 days ahead when the link says nothing', async () => {
    const { calendar } = await mountView('/ferias')

    expect(calendar()).toContain('Primeiro diaqua, 06/01')
  })

  it('moves the start to an allowed day tapped on the calendar', async () => {
    const { tapDay, calendar, answer } = await mountView()

    await tapDay('17')

    expect(answer()).toBe('Início escolhido: segunda, 17/05.')
    expect(calendar()).toContain('Primeiro diaseg, 17/05')
  })

  it('explains a refused day and keeps the start', async () => {
    const { tapDay, calendar, answer } = await mountView()

    await tapDay('14')

    expect(answer()).toBe('Não pode começar na sexta: o domingo (repouso) é daqui a 2 dias.')
    expect(calendar()).toContain('Primeiro diaseg, 03/05')
  })

  it('sells 10 days, resting the other 20', async () => {
    const { field, toggle, timeline } = await mountView('/ferias?inicio=2027-06-01')
    expect(field('Dias neste período').element.value).toBe('30')

    await toggle('Vender 10 dias').trigger('click')

    expect(field('Dias neste período').element.value).toBe('20')
    expect(timeline()).toContain('Abono (10 dias vendidos)R$ 1.666,671/3 do abonoR$ 555,56')
    expect(timeline()).toContain('Você recebeR$ 6.242,93')

    await toggle('Vender 10 dias').trigger('click')

    expect(field('Dias neste período').element.value).toBe('30')
  })

  it('keeps the last valid result while a field is wrong', async () => {
    const { wrapper, field, highlight } = await mountView()

    await field('Dias neste período').setValue('28')

    expect(wrapper.text()).toContain('Não dá para tirar 28 dias de 30')
    expect(highlight()).toContain('R$ 1.844,31')
  })

  it('adds the 13th salary to the vacation pay', async () => {
    const { toggle, timeline } = await mountView()

    await toggle('Adiantar o 13º').trigger('click')

    expect(timeline()).toContain('1ª parcela do 13ºR$ 2.500,00')
  })

  it('says why the 13th salary cannot come with a vacation in January', async () => {
    const { toggle, timeline } = await mountView('/ferias?inicio=2027-01-11&adiantar=1')

    const control = toggle('Adiantar o 13º')

    expect(control.attributes()).toHaveProperty('disabled')
    expect(control.attributes('aria-checked')).toBe('false')
    expect(control.text()).toContain('de fevereiro a novembro, e o início é em janeiro')
    expect(timeline()).not.toContain('1ª parcela do 13º')
  })

  it('asks for another start when the days off change under it', async () => {
    const { wrapper, calendar, answer } = await mountView()

    // Com a segunda de folga, o 03/05 deixa de servir.
    await wrapper.get('button[aria-label="Segunda"]').trigger('click')

    expect(answer()).toBe('Não pode começar na segunda: é dia de folga.')
    expect(calendar()).toContain('As férias não podem mais começar em 03/05')
  })

  it('writes the change to the address, with the whole form', async () => {
    const { router, field } = await mountView()

    await field('Salário bruto').setValue('6.000,00')
    await new Promise((resolve) => setTimeout(resolve, QUERY_SYNC_DELAY_MS + 50))

    expect(router.currentRoute.value.query).toMatchObject({
      salario: '6000',
      inicio: '2027-05-03',
      dias: '9',
    })
  })

  it('shares the salary with the other pages and starts from it', async () => {
    const first = await mountView('/ferias?salario=7000')
    expect(useWorkerProfileStore(first.pinia).profile.salaryCents).toBe(700_000)

    await first.field('Salário bruto').setValue('8.000,00')
    const second = await mountView('/ferias', first.pinia)

    expect(second.field('Salário bruto').element.value.replace(/\s/g, ' ')).toBe('R$ 8.000,00')
  })

  it('copies a link that opens the same vacation', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const first = await mountView()
    await first.tapDay('17')

    const share = first.wrapper.findAll('button').find((button) => button.text() === 'Copiar link')!
    await share.trigger('click')

    const link = new URL(writeText.mock.calls[0]![0])
    const second = await mountView(link.pathname + link.search)
    expect(second.timeline()).toBe(first.timeline())
  })
})
