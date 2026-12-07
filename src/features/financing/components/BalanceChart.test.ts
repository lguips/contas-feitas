import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { buildPriceSchedule } from '../core/price'
import { buildSacSchedule } from '../core/sac'
import type { LoanInput } from '../core/types'
import BalanceChart from './BalanceChart.vue'

const SHORT_LOAN = { principalCents: 100_000, monthlyRate: 0.01, months: 3 }

const schedulesOf = (loan: LoanInput) => ({
  price: buildPriceSchedule(loan),
  sac: buildSacSchedule(loan),
})

function mountChart(loan: LoanInput = SHORT_LOAN) {
  const wrapper = mount(BalanceChart, { props: schedulesOf(loan) })
  const series = () =>
    wrapper
      .getComponent({ name: 'Line' })
      .props('data')
      .datasets.map(({ label, data }: { label: string; data: { y: number }[] }) => ({
        label,
        balances: data.map((point) => point.y),
      }))
  // Intl puts a non-breaking space after "R$".
  const description = () => {
    const describedBy = wrapper.get('canvas').attributes('aria-describedby')
    return wrapper.get(`#${describedBy}`).text().replace(/\s+/g, ' ')
  }

  return { wrapper, series, description }
}

describe('BalanceChart', () => {
  it('draws the balance of both systems from the principal down to zero', () => {
    const { series } = mountChart()

    expect(series()).toEqual([
      { label: 'Price', balances: [100_000, 66_998, 33_666, 0] },
      { label: 'SAC', balances: [100_000, 66_667, 33_334, 0] },
    ])
  })

  it('follows the schedules it receives', async () => {
    const { wrapper, series } = mountChart()

    await wrapper.setProps(schedulesOf({ principalCents: 200_000, monthlyRate: 0, months: 2 }))

    expect(series()[0].balances).toEqual([200_000, 100_000, 0])
  })

  it('names the chart and describes it in text', () => {
    const { wrapper, description } = mountChart()

    expect(wrapper.get('canvas').attributes('aria-label')).toContain('saldo devedor')
    expect(description()).toBe(
      'A dívida começa em R$ 1.000,00. A Price quita em 3 meses; o SAC, em 3 meses. ' +
        'Depois de 1 mês, faltam R$ 669,98 na Price e R$ 666,67 no SAC.',
    )
  })

  it('does not talk about halfway when there is a single month', () => {
    const { description } = mountChart({ ...SHORT_LOAN, months: 1 })

    expect(description()).not.toContain('Depois de')
  })

  it('writes the money of the axis and of the tooltip in reais', () => {
    const { wrapper } = mountChart()
    const { scales, plugins } = wrapper.getComponent({ name: 'Line' }).props('options')
    const { title, label } = plugins.tooltip.callbacks
    const item = { dataset: { label: 'SAC' }, parsed: { x: 2, y: 33_334 } }

    expect(scales.y.ticks.callback(30_000_000).replace(/\s/g, ' ')).toBe('300 mil')
    expect(title([item])).toBe('Mês 2')
    expect(label(item).replace(/\s/g, ' ')).toBe('SAC: R$ 333,34')
  })

  it('labels only round marks of the time axis, with the unit on the last one', () => {
    const { wrapper } = mountChart({ ...SHORT_LOAN, principalCents: 30_000_000, months: 360 })
    const { ticks } = wrapper.getComponent({ name: 'Line' }).props('options').scales.x

    expect([0, 60, 90, 360].map((month) => ticks.callback(month))).toEqual([
      '0',
      '5',
      '',
      '30 anos',
    ])
  })
})
