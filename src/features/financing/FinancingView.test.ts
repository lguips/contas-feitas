import { describe, expect, it, vi } from 'vitest'
import { mountWithRouter } from '@/shared/testing/mountWithRouter'
import FinancingView from './FinancingView.vue'

async function mountView(path = '/financiamento') {
  const { wrapper } = await mountWithRouter(FinancingView, path)

  const field = (label: string) => {
    const id = wrapper
      .findAll('label')
      .find((candidate) => candidate.text() === label)!
      .attributes('for')

    return wrapper.get<HTMLInputElement>(`#${id}`)
  }

  // Intl puts a non-breaking space after "R$".
  const summary = () =>
    wrapper.get('section[aria-label="Resumo Price e SAC"]').text().replace(/\s+/g, ' ')

  return { wrapper, field, summary }
}

describe('FinancingView', () => {
  it('shows the result of the default simulation', async () => {
    const { summary } = await mountView()

    expect(summary()).toContain('R$ 2.638,52')
    expect(summary()).toContain('R$ 3.339,88')
  })

  it('updates the summary as the form changes', async () => {
    const { field, summary } = await mountView()

    await field('Valor financiado').setValue('1.000,00')
    await field('Taxa de juros (%)').setValue('0')
    await field('Prazo (meses)').setValue('4')

    expect(summary()).toContain('R$ 250,00')
    expect(summary()).toContain('Price e SAC cobram os mesmos juros')
  })

  it('shows what an extra amortization saves and applies it to the table and chart', async () => {
    const { wrapper, field } = await mountView()
    const text = () => wrapper.text().replace(/\s+/g, ' ')
    expect(text()).not.toContain('extras por mês')

    await field('Valor financiado').setValue('1.000,00')
    await field('Taxa de juros (%)').setValue('12,682503')
    await field('Prazo (meses)').setValue('3')
    await field('Amortização extra por mês (opcional)').setValue('200')

    expect(text()).toContain('Com R$ 200,00 extras por mês')
    expect(text()).toContain('quita em 2 meses · economiza R$ 5,37 em juros')
    // The balance chart's description and the table follow the shorter schedule.
    expect(text()).toContain('A Price quita em 2 meses; o SAC, em 2 meses.')
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
  })

  it('keeps the installments table in step with the form', async () => {
    const { wrapper } = await mountView()
    expect(wrapper.findAll('tbody tr')).toHaveLength(360)

    await wrapper.get('input[inputmode="numeric"]').setValue('12')

    expect(wrapper.findAll('tbody tr')).toHaveLength(12)
  })

  it('fills the form and the result from a shared link', async () => {
    const { field, summary } = await mountView('/financiamento?valor=1000&taxa=0&prazo=4')

    expect(field('Valor financiado').element.value.replace(/\s/g, ' ')).toBe('R$ 1.000,00')
    expect(field('Taxa de juros (%)').element.value).toBe('0')
    expect(field('Prazo (meses)').element.value).toBe('4')
    expect(summary()).toContain('R$ 250,00')
  })

  it('copies a link that opens the same simulation', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const first = await mountView()
    await first.field('Valor financiado').setValue('200.000,00')
    await first.field('Prazo (meses)').setValue('120')

    const share = first.wrapper
      .findAll('button')
      .find((button) => button.text() === 'Copiar link da simulação')!
    await share.trigger('click')

    const link = new URL(writeText.mock.calls[0]![0])
    const second = await mountView(link.pathname + link.search)
    expect(second.summary()).toBe(first.summary())
    vi.unstubAllGlobals()
  })
})
