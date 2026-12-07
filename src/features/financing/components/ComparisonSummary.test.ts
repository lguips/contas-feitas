import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { DEFAULT_SIMULATION } from '../core/defaults'
import { buildPriceSchedule } from '../core/price'
import { yearlyToMonthly } from '../core/rates'
import { buildSacSchedule } from '../core/sac'
import type { LoanInput } from '../core/types'
import ComparisonSummary from './ComparisonSummary.vue'

const realistic: LoanInput = {
  principalCents: DEFAULT_SIMULATION.principalCents,
  monthlyRate: yearlyToMonthly(DEFAULT_SIMULATION.rate),
  months: DEFAULT_SIMULATION.months,
}

function schedules(loan: LoanInput) {
  return { price: buildPriceSchedule(loan), sac: buildSacSchedule(loan) }
}

/** The text with normal spaces: formatBRL uses a non-breaking one after "R$". */
function textOf(element: { text: () => string }) {
  return element.text().replace(/\s+/g, ' ')
}

function mountSummary(loan: LoanInput = realistic) {
  const wrapper = mount(ComparisonSummary, { props: schedules(loan) })
  const [price, sac] = wrapper.findAll('[role="article"]')

  return { wrapper, price: textOf(price!), sac: textOf(sac!) }
}

describe('ComparisonSummary', () => {
  it('shows payments and totals of the price schedule', () => {
    const { price } = mountSummary()

    expect(price).toContain('R$ 2.638,52 1ª parcela')
    expect(price).toContain('igual todo mês; só a última é de R$ 2.642,38')
    expect(price).toContain('Total de jurosR$ 649.871,06')
    expect(price).toContain('Total pagoR$ 949.871,06')
  })

  it('shows payments and totals of the sac schedule', () => {
    const { sac } = mountSummary()

    expect(sac).toContain('R$ 3.339,88 1ª parcela')
    expect(sac).toContain('cai mês a mês; a última é de R$ 841,50')
    expect(sac).toContain('Total de jurosR$ 452.433,49')
    expect(sac).toContain('Total pagoR$ 752.433,49')
  })

  it('highlights what sac saves and what it costs in the first payment', () => {
    const { wrapper } = mountSummary()

    expect(textOf(wrapper)).toContain('No SAC você paga R$ 197.437,57 a menos de juros')
    expect(textOf(wrapper)).toContain(
      'Em troca, a primeira parcela é R$ 701,36 maior que na Price.',
    )
  })

  it('highlights price when a large extra makes it cheaper, without a trade-off', () => {
    const { wrapper } = mountSummary({ ...realistic, extraMonthlyCents: 300_000 })

    expect(textOf(wrapper)).toContain('Na Price você paga R$ 891,48 a menos de juros')
    expect(textOf(wrapper)).not.toContain('Em troca')
  })

  it('says both charge the same when there is no interest', () => {
    const { wrapper, price, sac } = mountSummary({
      principalCents: 120_000,
      monthlyRate: 0,
      months: 12,
    })

    expect(textOf(wrapper)).toContain('Price e SAC cobram os mesmos juros')
    expect(price).toContain('a mesma do 1º ao último mês')
    expect(sac).toContain('a última é de R$ 100,00')
    expect(sac).not.toContain('cai mês a mês')
  })

  it('calls a one-month loan a single payment', () => {
    const { price, sac } = mountSummary({ ...realistic, months: 1 })

    expect(price).toContain('parcela única')
    expect(sac).toContain('parcela única')
  })

  it('follows new schedules', async () => {
    const { wrapper } = mountSummary()

    await wrapper.setProps(schedules({ principalCents: 100_000, monthlyRate: 0.01, months: 3 }))

    expect(textOf(wrapper)).toContain('No SAC você paga R$ 0,07 a menos de juros')
  })
})
