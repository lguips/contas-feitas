import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, type Pinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from '@/router'
import { QUERY_SYNC_DELAY_MS } from '@/shared/composables/useQuerySync'
import { useWorkerProfileStore } from './stores/workerProfile'
import ThirteenthView from './ThirteenthView.vue'

// R$ 6.000,00 o ano todo: o caso T3 da tabela de referência.
const LINK = '/decimo-terceiro?ano=2026&salario=6000'

async function mountView(path = LINK, pinia: Pinia = createPinia()) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  const wrapper = mount(ThirteenthView, { global: { plugins: [router, pinia] } })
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
    pinia,
    field,
    button,
    highlight: () => region('Quanto você recebe'),
    first: () => region('1ª parcela'),
    second: () => region('2ª parcela'),
    breakdown: () => region('Por que a 2ª parcela é menor'),
    page: () => clean(wrapper.text()),
  }
}

describe('ThirteenthView', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 7))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('shows both installments, with their dates and deductions', async () => {
    const { highlight, first, second, breakdown } = await mountView()

    expect(highlight()).toContain('Seu 13º de 2026, líquidoR$ 4.973,39')
    expect(highlight()).toContain('12 de 12 meses')
    expect(first()).toContain('R$ 3.000,00até segunda, 30/11')
    expect(second()).toContain('R$ 1.973,39até sexta, 18/12')
    expect(breakdown()).toContain('13º bruto (12/12 de R$ 6.000,00)R$ 6.000,00')
    expect(breakdown()).toContain('INSS sobre o 13º inteiro− R$ 641,51')
    expect(breakdown()).toContain('Imposto de renda sobre o 13º inteiro− R$ 385,10')
  })

  it('counts only the months since the admission', async () => {
    const { button, field, highlight, first, second } = await mountView(
      '/decimo-terceiro?ano=2026&salario=5000',
    )

    await button('Entrei na empresa neste ano').trigger('click')
    await field('Data de admissão').setValue('2026-03-10')

    // O caso T6.
    expect(highlight()).toContain('10 de 12 meses')
    expect(first()).toContain('R$ 1.875,00')
    expect(second()).toContain('R$ 1.903,07')
  })

  it('refuses an admission from another year, keeping the last result', async () => {
    const { field, highlight, page } = await mountView(`${LINK}&admissao=2026-03-10`)

    await field('Data de admissão').setValue('2025-03-10')

    expect(page()).toContain('Informe uma admissão em 2026.')
    expect(highlight()).toContain('10 de 12 meses')
  })

  it('takes a hire of one year as already employed in the next', async () => {
    const { button, highlight, page } = await mountView(`${LINK}&admissao=2026-03-10`)

    await button('2027').trigger('click')

    expect(highlight()).toContain('Seu 13º de 2027')
    expect(highlight()).toContain('12 de 12 meses')
    expect(page()).not.toContain('Data de admissão')
    expect(page()).toContain('tabelas de INSS e IR de 2026')

    await button('2026').trigger('click')

    expect(highlight()).toContain('10 de 12 meses')
  })

  it('offers the year of the link along with this one and the next', async () => {
    const { wrapper } = await mountView('/decimo-terceiro?ano=2030')

    const years = wrapper.get('[aria-label="Ano"]').findAll('button')

    expect(years.map((year) => year.text())).toEqual(['2026', '2027', '2030'])
  })

  it('takes out a month lost to absences', async () => {
    const { wrapper, highlight } = await mountView()

    await wrapper.get('button[aria-label="Março"]').trigger('click')

    expect(highlight()).toContain('11 de 12 meses')
  })

  it('says there is no 13th salary when no month counts', async () => {
    const { wrapper, page } = await mountView(`${LINK}&faltas=1,2,3,4,5,6,7,8,9,10,11,12`)

    expect(page()).toContain('não há 13º em 2026')
    expect(wrapper.find('[aria-label="1ª parcela"]').exists()).toBe(false)
  })

  it('drops the date of an advance already paid with the vacation', async () => {
    const { button, first } = await mountView()

    await button('Já recebi a 1ª parcela nas férias').trigger('click')

    expect(first()).toContain('já veio com as férias')
    expect(first()).not.toContain('30/11')
  })

  it('writes the change to the address, with the whole form', async () => {
    const { router, field } = await mountView()

    await field('Dependentes').setValue('2')
    await new Promise((resolve) => setTimeout(resolve, QUERY_SYNC_DELAY_MS + 50))

    expect(router.currentRoute.value.query).toMatchObject({
      ano: '2026',
      salario: '6000',
      dependentes: '2',
    })
  })

  it('starts from the salary of the other pages and shares its own', async () => {
    const pinia = createPinia()
    useWorkerProfileStore(pinia).update({ salaryCents: 800_000 })

    const { field } = await mountView('/decimo-terceiro', pinia)
    expect(field('Salário bruto').element.value.replace(/\s/g, ' ')).toBe('R$ 8.000,00')

    await field('Salário bruto').setValue('9.000,00')

    expect(useWorkerProfileStore(pinia).profile.salaryCents).toBe(900_000)
  })

  it('copies a link that opens the same 13th salary', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const first = await mountView(`${LINK}&admissao=2026-03-10&faltas=5`)

    await first.button('Copiar link').trigger('click')

    const link = new URL(writeText.mock.calls[0]![0])
    const second = await mountView(link.pathname + link.search)
    expect(second.breakdown()).toBe(first.breakdown())
  })
})
