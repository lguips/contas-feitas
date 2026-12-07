import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { buildPriceSchedule } from '../core/price'
import { buildSacSchedule } from '../core/sac'
import type { LoanInput } from '../core/types'
import InterestSplitChart from './InterestSplitChart.vue'

const SHORT_LOAN = { principalCents: 100_000, monthlyRate: 0.01, months: 3 }
const LONG_LOAN = { principalCents: 30_000_000, monthlyRate: 0.01, months: 360 }

const schedulesOf = (loan: LoanInput) => ({
  price: buildPriceSchedule(loan),
  sac: buildSacSchedule(loan),
})

function mountChart(loan: LoanInput = SHORT_LOAN) {
  const wrapper = mount(InterestSplitChart, { props: schedulesOf(loan) })
  const chart = () => wrapper.getComponent({ name: 'Bar' })
  const series = () =>
    Object.fromEntries(
      chart()
        .props('data')
        .datasets.map(({ label, data }: { label: string; data: number[] }) => [label, data]),
    )
  const choose = (system: string) =>
    wrapper
      .findAll('button')
      .find((button) => button.text() === system)!
      .trigger('click')
  // Intl puts a non-breaking space after "R$".
  const description = () => {
    const describedBy = wrapper.get('canvas').attributes('aria-describedby')
    return wrapper.get(`#${describedBy}`).text().replace(/\s+/g, ' ')
  }

  return { wrapper, chart, series, choose, description }
}

describe('InterestSplitChart', () => {
  it('splits each month of the Price table into interest and amortization', () => {
    const { chart, series } = mountChart()

    expect(chart().props('data').labels).toEqual([1, 2, 3])
    expect(series()).toEqual({
      Amortização: [33_002, 33_332, 33_666],
      Juros: [1_000, 670, 337],
    })
  })

  it('switches to the SAC table', async () => {
    const { series, choose } = mountChart()

    await choose('SAC')

    expect(series()).toEqual({
      Amortização: [33_333, 33_333, 33_334],
      Juros: [1_000, 667, 333],
    })
  })

  it('keeps the same scale in both systems', async () => {
    const { chart, choose } = mountChart()
    const highest = () => chart().props('options').scales.y.max

    const inPrice = highest()
    await choose('SAC')

    // The first SAC installment is the tallest bar of the two tables.
    expect(inPrice).toBe(34_333)
    expect(highest()).toBe(34_333)
  })

  it('groups a long term by year and names the first, middle and last', () => {
    const { chart } = mountChart(LONG_LOAN)
    const { ticks } = chart().props('options').scales.x

    expect(chart().props('data').labels).toHaveLength(30)
    expect([0, 1, 14, 29].map((index) => ticks.callback(index))).toEqual([
      'ano 1',
      '',
      'ano 15',
      'ano 30',
    ])
  })

  it('names every bar when there are only a few', () => {
    const { chart } = mountChart({ ...SHORT_LOAN, months: 4 })
    const { ticks } = chart().props('options').scales.x

    expect([0, 1, 2, 3].map((index) => ticks.callback(index))).toEqual([
      'mês 1',
      'mês 2',
      'mês 3',
      'mês 4',
    ])
  })

  it('follows the schedules it receives', async () => {
    const { wrapper, series } = mountChart()

    await wrapper.setProps(schedulesOf({ principalCents: 200_000, monthlyRate: 0, months: 2 }))

    expect(series()).toEqual({ Amortização: [100_000, 100_000], Juros: [0, 0] })
  })

  it('names the chart and describes its start and end in text', async () => {
    const { wrapper, choose, description } = mountChart()

    expect(wrapper.get('canvas').attributes('aria-label')).toBe(
      'Gráfico de juros e amortização por mês, tabela Price',
    )
    expect(description()).toBe(
      'No mês 1, R$ 10,00 de juros e R$ 330,02 de amortização. ' +
        'No mês 3, R$ 3,37 de juros e R$ 336,66 de amortização.',
    )

    await choose('SAC')

    expect(wrapper.get('canvas').attributes('aria-label')).toContain('tabela SAC')
  })

  it('describes a single period once', () => {
    const { description } = mountChart({ ...SHORT_LOAN, months: 1 })

    expect(description()).toBe('No mês 1, R$ 10,00 de juros e R$ 1.000,00 de amortização.')
  })

  it('writes the tooltip with the period and the money in reais', () => {
    const { chart } = mountChart()
    const { title, label } = chart().props('options').plugins.tooltip.callbacks
    const item = { label: '2', dataset: { label: 'Juros' }, parsed: { y: 670 } }

    expect(title([item])).toBe('Mês 2')
    expect(label(item).replace(/\s/g, ' ')).toBe('Juros: R$ 6,70')
  })
})
