import { describe, expect, it } from 'vitest'
import { buildBalanceOverTime, termAxis } from './balance'
import { buildPriceSchedule } from './price'
import { buildSacSchedule } from './sac'
import type { LoanInput } from './types'

function balanceOf(loan: LoanInput) {
  return buildBalanceOverTime({ price: buildPriceSchedule(loan), sac: buildSacSchedule(loan) })
}

describe('buildBalanceOverTime', () => {
  it('starts at the principal and follows the 3-month reference table', () => {
    const balance = balanceOf({ principalCents: 100_000, monthlyRate: 0.01, months: 3 })

    expect(balance).toEqual({
      principalCents: 100_000,
      priceCents: [100_000, 66_998, 33_666, 0],
      sacCents: [100_000, 66_667, 33_334, 0],
      months: 3,
    })
  })

  it('keeps the debt paid first at zero until the other one ends', () => {
    // With a high extra, the two schedules end in different months.
    const loan = {
      principalCents: 30_000_000,
      monthlyRate: 0.01,
      months: 360,
      extraMonthlyCents: 300_000,
    }
    const price = buildPriceSchedule(loan)
    const sac = buildSacSchedule(loan)

    const balance = buildBalanceOverTime({ price, sac })

    expect(price.months).not.toBe(sac.months)
    expect(balance.months).toBe(Math.max(price.months, sac.months))
    expect(balance.priceCents).toHaveLength(balance.months + 1)
    expect(balance.sacCents).toHaveLength(balance.months + 1)
    expect(balance.priceCents[price.months]).toBe(0)
    expect(balance.sacCents[balance.months]).toBe(0)
    expect(balance.principalCents).toBe(30_000_000)
  })
})

describe('termAxis', () => {
  it.each([
    [1, 'months', 1],
    [8, 'months', 1],
    [9, 'months', 3],
    [24, 'months', 3],
    [25, 'years', 12],
    [84, 'years', 12],
    [85, 'years', 24],
    [168, 'years', 24],
    [169, 'years', 60],
    [420, 'years', 60],
  ] as const)('marks %d months in %s, every %d months', (months, unit, stepMonths) => {
    expect(termAxis(months)).toEqual({ unit, stepMonths })
  })
})
