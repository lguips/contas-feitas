import { describe, expect, it } from 'vitest'
import { buildSacSchedule } from './sac'

const loan = { principalCents: 100_000, monthlyRate: 0.01, months: 3 }

describe('buildSacSchedule', () => {
  it('matches the hand-calculated 3-month table', () => {
    const schedule = buildSacSchedule(loan)

    expect(schedule).toEqual({
      installments: [
        {
          month: 1,
          paymentCents: 34_333,
          interestCents: 1_000,
          amortizationCents: 33_333,
          extraCents: 0,
          balanceCents: 66_667,
        },
        {
          month: 2,
          paymentCents: 34_000,
          interestCents: 667,
          amortizationCents: 33_333,
          extraCents: 0,
          balanceCents: 33_334,
        },
        {
          month: 3,
          paymentCents: 33_667,
          interestCents: 333,
          amortizationCents: 33_334,
          extraCents: 0,
          balanceCents: 0,
        },
      ],
      totalInterestCents: 2_000,
      totalPaidCents: 102_000,
      months: 3,
    })
  })

  it.each([
    { principalCents: 200, amortizations: [66, 66, 68] },
    { principalCents: 2, amortizations: [0, 0, 2] },
  ])(
    'leaves the whole remainder of $principalCents cents to the last month',
    ({ principalCents, amortizations }) => {
      const schedule = buildSacSchedule({ principalCents, monthlyRate: 0, months: 3 })

      expect(schedule.installments.map((i) => i.amortizationCents)).toEqual(amortizations)
      expect(schedule.totalInterestCents).toBe(0)
      expect(schedule.totalPaidCents).toBe(principalCents)
    },
  )

  it('pays everything at once when the term is a single month', () => {
    const schedule = buildSacSchedule({ ...loan, months: 1 })

    expect(schedule.installments).toHaveLength(1)
    expect(schedule.installments[0]).toMatchObject({ paymentCents: 101_000, balanceCents: 0 })
  })

  it.each([{ principalCents: 0 }, { months: 0 }, { monthlyRate: -0.01 }])(
    'rejects the impossible input %o',
    (override) => {
      expect(() => buildSacSchedule({ ...loan, ...override })).toThrow(RangeError)
    },
  )
})
