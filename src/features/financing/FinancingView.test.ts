import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import FinancingView from './FinancingView.vue'

function mountView() {
  const wrapper = mount(FinancingView)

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

  return { field, summary }
}

describe('FinancingView', () => {
  it('shows the result of the default simulation', () => {
    const { summary } = mountView()

    expect(summary()).toContain('R$ 2.638,52')
    expect(summary()).toContain('R$ 3.339,88')
  })

  it('updates the summary as the form changes', async () => {
    const { field, summary } = mountView()

    await field('Valor financiado').setValue('1.000,00')
    await field('Taxa de juros (%)').setValue('0')
    await field('Prazo (meses)').setValue('4')

    expect(summary()).toContain('R$ 250,00')
    expect(summary()).toContain('Price e SAC cobram os mesmos juros')
  })

  it('keeps the installments table in step with the form', async () => {
    const wrapper = mount(FinancingView)
    expect(wrapper.findAll('tbody tr')).toHaveLength(360)

    await wrapper.get('input[inputmode="numeric"]').setValue('12')

    expect(wrapper.findAll('tbody tr')).toHaveLength(12)
  })
})
