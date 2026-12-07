import { describe, expect, it } from 'vitest'
import { buildPriceSchedule } from './price'
import { buildSacSchedule } from './sac'

const loan = { principalCents: 100_000, monthlyRate: 0.01, months: 12 }

// O extra mora no mês a mês comum, então o mesmo contrato vale para os dois sistemas.
describe.each([
  { system: 'Price', build: buildPriceSchedule },
  { system: 'SAC', build: buildSacSchedule },
])('monthly extra amortization ($system)', ({ build }) => {
  it('changes nothing when the extra is zero', () => {
    expect(build({ ...loan, extraMonthlyCents: 0 })).toEqual(build(loan))
  })

  it('settles the debt in the first month, without overpaying, when the extra is huge', () => {
    const schedule = build({ ...loan, extraMonthlyCents: 100_000_000 })

    const [first] = schedule.installments
    expect(schedule.months).toBe(1)
    expect(first?.balanceCents).toBe(0)
    expect(first?.amortizationCents).toBeGreaterThan(0)
    expect(schedule.totalInterestCents).toBe(1_000)
    expect(schedule.totalPaidCents).toBe(101_000)
  })

  it.each([-1, 100.5, Number.NaN])('rejects the impossible extra %s', (extraMonthlyCents) => {
    expect(() => build({ ...loan, extraMonthlyCents })).toThrow(RangeError)
  })
})
