import { describe, expect, it } from 'vitest'
import { buildPriceSchedule } from './price'

const loan = { principalCents: 100_000, monthlyRate: 0.01, months: 3 }

describe('buildPriceSchedule', () => {
  it('matches the hand-calculated 3-month table', () => {
    const schedule = buildPriceSchedule(loan)

    expect(schedule).toEqual({
      installments: [
        {
          month: 1,
          paymentCents: 34_002,
          interestCents: 1_000,
          amortizationCents: 33_002,
          extraCents: 0,
          balanceCents: 66_998,
        },
        {
          month: 2,
          paymentCents: 34_002,
          interestCents: 670,
          amortizationCents: 33_332,
          extraCents: 0,
          balanceCents: 33_666,
        },
        {
          month: 3,
          paymentCents: 34_003,
          interestCents: 337,
          amortizationCents: 33_666,
          extraCents: 0,
          balanceCents: 0,
        },
      ],
      totalInterestCents: 2_007,
      totalPaidCents: 102_007,
      months: 3,
    })
  })

  it('subtracts the extra from the balance after the payment and ends earlier', () => {
    const schedule = buildPriceSchedule({ ...loan, extraMonthlyCents: 40_000 })

    expect(schedule).toEqual({
      installments: [
        {
          month: 1,
          paymentCents: 34_002,
          interestCents: 1_000,
          amortizationCents: 33_002,
          extraCents: 40_000,
          balanceCents: 26_998,
        },
        {
          month: 2,
          paymentCents: 27_268,
          interestCents: 270,
          amortizationCents: 26_998,
          extraCents: 0,
          balanceCents: 0,
        },
      ],
      totalInterestCents: 1_270,
      totalPaidCents: 101_270,
      months: 2,
    })
  })

  it('keeps the fixed payment and shortens the term with a monthly extra', () => {
    const yearLoan = { ...loan, months: 12 }
    const fixedCents = buildPriceSchedule(yearLoan).installments[0]?.paymentCents

    const schedule = buildPriceSchedule({ ...yearLoan, extraMonthlyCents: 5_000 })

    const beforeLast = schedule.installments.slice(0, -1)
    expect(schedule.months).toBeLessThan(12)
    expect(beforeLast.every((i) => i.paymentCents === fixedCents)).toBe(true)
  })

  it.each([
    { principalCents: 100_000, payments: [33_333, 33_333, 33_334] },
    { principalCents: 200, payments: [67, 67, 66] },
  ])(
    'splits $principalCents cents without interest at rate zero',
    ({ principalCents, payments }) => {
      const schedule = buildPriceSchedule({ principalCents, monthlyRate: 0, months: 3 })

      expect(schedule.installments.map((i) => i.paymentCents)).toEqual(payments)
      expect(schedule.totalInterestCents).toBe(0)
      expect(schedule.totalPaidCents).toBe(principalCents)
    },
  )

  it('pays everything at once when the term is a single month', () => {
    const schedule = buildPriceSchedule({ ...loan, months: 1 })

    expect(schedule.installments).toHaveLength(1)
    expect(schedule.installments[0]).toMatchObject({ paymentCents: 101_000, balanceCents: 0 })
  })

  it('ends early, never below zero, when the rounded payment settles the debt before term', () => {
    // A parcela arredondada para cima, composta por 420 meses, quita a dívida no mês 418.
    const schedule = buildPriceSchedule({ ...loan, months: 420 })

    const last = schedule.installments[schedule.installments.length - 1]
    const amortized = schedule.installments.reduce((sum, i) => sum + i.amortizationCents, 0)
    expect(schedule.months).toBe(418)
    expect(schedule.installments).toHaveLength(418)
    expect(last?.balanceCents).toBe(0)
    expect(last?.paymentCents).toBeLessThan(1_016)
    expect(amortized).toBe(loan.principalCents)
  })

  it.each([
    { principalCents: 0 },
    { principalCents: -100 },
    { principalCents: 100.5 },
    { months: 0 },
    { months: 1.5 },
    { monthlyRate: -0.01 },
    { monthlyRate: Number.NaN },
  ])('rejects the impossible input %o', (override) => {
    expect(() => buildPriceSchedule({ ...loan, ...override })).toThrow(RangeError)
  })
})
