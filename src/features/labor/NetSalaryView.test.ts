import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, type Pinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from '@/router'
import { QUERY_SYNC_DELAY_MS } from '@/shared/composables/useQuerySync'
import NetSalaryView from './NetSalaryView.vue'
import { useWorkerProfileStore } from './stores/workerProfile'

// R$ 6.000,00 com R$ 400,00 de vale-transporte, o exemplo do mockup.
const LINK = '/salario-liquido?salario=6000&transporte=400'

async function mountView(path = LINK, pinia: Pinia = createPinia()) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  const wrapper = mount(NetSalaryView, { global: { plugins: [router, pinia] } })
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
  const button = (text: string) =>
    wrapper.findAll('button').find((candidate) => candidate.text().startsWith(text))!

  return {
    router,
    wrapper,
    field,
    button,
    highlight: () => region('Quanto você recebe'),
    breakdown: () => region('Para onde vai o bruto'),
    fgts: () => region('FGTS do mês'),
    inss: () => region('INSS faixa a faixa'),
    irrf: () => region('Imposto de renda'),
    page: () => clean(wrapper.text()),
  }
}

describe('NetSalaryView', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 8))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('shows the net salary and where the rest goes', async () => {
    const { highlight, breakdown, fgts, inss, irrf } = await mountView()

    expect(highlight()).toContain('Seu salário líquidoR$ 4.613,39')
    expect(highlight()).toContain('de R$ 6.000,00 brutos')
    expect(breakdown()).toContain('descontos: 23,1% do bruto')
    expect(breakdown()).toContain('INSS − R$ 641,51')
    expect(breakdown()).toContain('Imposto de renda − R$ 385,10')
    expect(breakdown()).toContain('6% do salário; o custo é R$ 400,00− R$ 360,00')
    expect(fgts()).toContain('R$ 480,00')
    expect(inss()).toContain('TotalR$ 641,51')
    expect(irrf()).toContain('Base de cálculo R$ 5.358,49')
    expect(irrf()).toContain('IR descontadoR$ 385,10')
    expect(irrf()).toContain('é o seu caso')
  })

  it('leaves out of the bar and the list what is not deducted', async () => {
    const { wrapper, breakdown } = await mountView('/salario-liquido?salario=3000')

    expect(wrapper.get('[role="img"]').attributes('aria-label')!.replace(/\s/g, ' ')).toBe(
      'De R$ 3.000,00: Líquido R$ 2.751,40, INSS R$ 248,60',
    )
    expect(breakdown()).not.toContain('Vale-transporte')
    expect(breakdown()).not.toContain('Pensão')
    expect(breakdown()).toContain('Imposto de renda R$ 0,00')
  })

  it('finds the salary to ask for when the person wants a net amount', async () => {
    const { button, field, highlight, breakdown } = await mountView('/salario-liquido')

    await button('Quero um líquido').trigger('click')
    await field('Média de adicionais').setValue('300,00')

    expect(highlight()).toContain('Para receber R$ 4.000,00, peça um salário deR$ 4.120,36')
    expect(highlight()).toContain('R$ 4.420,36 brutos com os adicionais')
    expect(breakdown()).toContain('Salário R$ 4.120,36Média de adicionais R$ 300,00')
  })

  it('does not take the salary found for the salary of the person', async () => {
    const pinia = createPinia()
    const { field } = await mountView('/salario-liquido?modo=liquido&liquido=8000', pinia)

    await field('Quanto quer receber').setValue('9.000,00')

    expect(useWorkerProfileStore(pinia).profile.salaryCents).toBe(500_000)
  })

  it('refuses deductions bigger than what is left, keeping the last result', async () => {
    const { field, highlight, page } = await mountView()

    await field('Outros descontos').setValue('9.000,00')

    expect(page()).toContain('passam em')
    expect(highlight()).toContain('R$ 4.613,39')
  })

  it('writes the change to the address, with the whole form', async () => {
    const { router, field } = await mountView()

    await field('Dependentes').setValue('2')
    await new Promise((resolve) => setTimeout(resolve, QUERY_SYNC_DELAY_MS + 50))

    expect(router.currentRoute.value.query).toMatchObject({
      modo: 'bruto',
      salario: '6000',
      dependentes: '2',
      transporte: '400',
    })
  })

  it('starts from the salary of the other pages and shares its own', async () => {
    const pinia = createPinia()
    useWorkerProfileStore(pinia).update({ salaryCents: 800_000 })

    const { field } = await mountView('/salario-liquido', pinia)
    expect(field('Salário bruto').element.value.replace(/\s/g, ' ')).toBe('R$ 8.000,00')

    await field('Salário bruto').setValue('9.000,00')

    expect(useWorkerProfileStore(pinia).profile.salaryCents).toBe(900_000)
  })

  it('copies a link that opens the same salary', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const first = await mountView(`${LINK}&pensao=500&dependentes=1&outros=90`)

    await first.button('Copiar link').trigger('click')

    const link = new URL(writeText.mock.calls[0]![0])
    const second = await mountView(link.pathname + link.search)
    expect(second.breakdown()).toBe(first.breakdown())
  })
})
