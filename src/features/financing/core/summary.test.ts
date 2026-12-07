import { describe, expect, it } from 'vitest'
import { buildPriceSchedule } from './price'
import { buildSacSchedule } from './sac'
import { summarizeComparison, summarizeSchedule } from './summary'
import type { LoanInput } from './types'

function compare(loan: LoanInput) {
  return summarizeComparison({ price: buildPriceSchedule(loan), sac: buildSacSchedule(loan) })
}

const threeMonths: LoanInput = { principalCents: 100_000, monthlyRate: 0.01, months: 3 }

describe('summarizeSchedule', () => {
  it('takes the first and last payments and the totals of the schedule', () => {
    const schedule = buildSacSchedule(threeMonths)

    expect(summarizeSchedule(schedule)).toEqual({
      firstPaymentCents: 34_333,
      lastPaymentCents: 33_667,
      totalInterestCents: 2_000,
      totalPaidCents: 102_000,
      months: 3,
    })
  })
})

describe('summarizeComparison', () => {
  it('tells how much higher the first payment of the cheaper system is', () => {
    const overview = compare(threeMonths)

    expect(overview.cheaperSystem).toBe('sac')
    expect(overview.differenceCents).toBe(7)
    expect(overview.higherFirstPaymentCents).toBe(34_333 - 34_002)
  })

  it('has no trade-off when price is cheaper because of a large extra amortization', () => {
    const overview = compare({
      principalCents: 30_000_000,
      monthlyRate: 0.00835516,
      months: 360,
      extraMonthlyCents: 300_000,
    })

    expect(overview.cheaperSystem).toBe('price')
    expect(overview.higherFirstPaymentCents).toBe(0)
  })

  it('has no cheaper system and no trade-off when both charge the same interest', () => {
    const overview = compare({ principalCents: 100_000, monthlyRate: 0, months: 3 })

    expect(overview.cheaperSystem).toBeNull()
    expect(overview.differenceCents).toBe(0)
    expect(overview.higherFirstPaymentCents).toBe(0)
  })
})
