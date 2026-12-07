import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { buildPriceSchedule } from '../core/price'
import { buildSacSchedule } from '../core/sac'
import type { LoanInput } from '../core/types'
import InstallmentsTable from './InstallmentsTable.vue'

const LOAN = { principalCents: 100_000, monthlyRate: 0.01, months: 3 }

const schedulesOf = (loan: LoanInput) => ({
  price: buildPriceSchedule(loan),
  sac: buildSacSchedule(loan),
})

function mountTable(loan: LoanInput = LOAN) {
  const wrapper = mount(InstallmentsTable, { props: schedulesOf(loan) })
  const rows = () =>
    wrapper.findAll('tbody tr').map((row) => row.findAll('th, td').map((cell) => cell.text()))
  const choose = (system: string) =>
    wrapper
      .findAll('[role="tab"]')
      .find((tab) => tab.text() === system)!
      .trigger('mousedown', { button: 0 })

  return { wrapper, rows, choose }
}

describe('InstallmentsTable', () => {
  it('lists month, payment, interest, amortization, extra and balance of the Price table', () => {
    const { wrapper, rows } = mountTable()

    expect(wrapper.findAll('thead th').map((cell) => cell.text())).toEqual([
      'Mês',
      'Parcela',
      'Juros',
      'Amortização',
      'Extra',
      'Saldo devedor',
    ])
    expect(rows()).toEqual([
      ['1', '340,02', '10,00', '330,02', '0,00', '669,98'],
      ['2', '340,02', '6,70', '333,32', '0,00', '336,66'],
      ['3', '340,03', '3,37', '336,66', '0,00', '0,00'],
    ])
  })

  it('switches to the SAC table', async () => {
    const { rows, choose } = mountTable()

    await choose('SAC')

    expect(rows()[0]).toEqual(['1', '343,33', '10,00', '333,33', '0,00', '666,67'])
    expect(rows()).toHaveLength(3)
  })

  it('follows a new simulation and shows the extra payments', async () => {
    const { wrapper, rows } = mountTable()

    await wrapper.setProps(schedulesOf({ ...LOAN, extraMonthlyCents: 50_000 }))

    expect(rows()).toHaveLength(2)
    expect(rows()[0]![4]).toBe('500,00')
  })
})
