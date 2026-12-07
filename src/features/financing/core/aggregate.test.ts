import { describe, expect, it } from 'vitest'
import { aggregateByYear, buildInterestSplit } from './aggregate'
import { buildPriceSchedule } from './price'
import { yearlyToMonthly } from './rates'
import { buildSacSchedule } from './sac'
import type { Schedule } from './types'

const realisticLoan = {
  principalCents: 30_000_000,
  monthlyRate: yearlyToMonthly(0.105),
  months: 360,
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

describe('aggregateByYear', () => {
  it('adds up the hand-calculated 3-month table into a single year', () => {
    const schedule = buildPriceSchedule({ principalCents: 100_000, monthlyRate: 0.01, months: 3 })

    expect(aggregateByYear(schedule)).toEqual([
      { year: 1, interestCents: 2_007, amortizationCents: 100_000, extraCents: 0 },
    ])
  })

  // SAC de R$ 1.500,00 em 15 meses sem juros: R$ 100,00 de amortização por mês.
  it('starts a new year every 12 installments and keeps the incomplete one', () => {
    const schedule = buildSacSchedule({ principalCents: 150_000, monthlyRate: 0, months: 15 })

    expect(aggregateByYear(schedule)).toEqual([
      { year: 1, interestCents: 0, amortizationCents: 120_000, extraCents: 0 },
      { year: 2, interestCents: 0, amortizationCents: 30_000, extraCents: 0 },
    ])
  })

  // Com R$ 50,00 de extra, são R$ 150,00 por mês: a dívida acaba em 10 meses.
  it('keeps the extra apart from the amortization', () => {
    const schedule = buildSacSchedule({
      principalCents: 150_000,
      monthlyRate: 0,
      months: 15,
      extraMonthlyCents: 5_000,
    })

    expect(aggregateByYear(schedule)).toEqual([
      { year: 1, interestCents: 0, amortizationCents: 100_000, extraCents: 50_000 },
    ])
  })

  it.each([
    { name: 'Price', schedule: buildPriceSchedule(realisticLoan), years: 30 },
    { name: 'SAC', schedule: buildSacSchedule(realisticLoan), years: 30 },
    {
      name: 'Price with extra',
      schedule: buildPriceSchedule({ ...realisticLoan, extraMonthlyCents: 300_000 }),
      years: 6,
    },
  ])('loses no cent across the years ($name)', ({ schedule, years }) => {
    const totals = aggregateByYear(schedule)

    expect(totals.map((total) => total.year)).toEqual(
      Array.from({ length: years }, (_, index) => index + 1),
    )
    expect(sum(totals.map((total) => total.interestCents))).toBe(schedule.totalInterestCents)
    expect(sum(totals.map((total) => total.amortizationCents + total.extraCents))).toBe(
      realisticLoan.principalCents,
    )
  })

  it('returns no years for a schedule without installments', () => {
    const empty: Schedule = {
      installments: [],
      totalInterestCents: 0,
      totalPaidCents: 0,
      months: 0,
    }

    expect(aggregateByYear(empty)).toEqual([])
  })
})

describe('buildInterestSplit', () => {
  const threeMonths = buildPriceSchedule({ principalCents: 100_000, monthlyRate: 0.01, months: 3 })

  it('keeps one period per month in a short term', () => {
    expect(buildInterestSplit(threeMonths, 3)).toEqual({
      unit: 'month',
      periods: [
        { period: 1, interestCents: 1_000, repaidCents: 33_002 },
        { period: 2, interestCents: 670, repaidCents: 33_332 },
        { period: 3, interestCents: 337, repaidCents: 33_666 },
      ],
    })
  })

  it.each([
    { months: 60, unit: 'month', periods: 60 },
    { months: 61, unit: 'year', periods: 6 },
  ])('groups by year only past 60 months ($months months)', ({ months, unit, periods }) => {
    const split = buildInterestSplit(buildSacSchedule({ ...realisticLoan, months }), months)

    expect(split.unit).toBe(unit)
    expect(split.periods).toHaveLength(periods)
  })

  // R$ 100,00 de amortização e R$ 50,00 de extra por mês.
  it('counts the extra as money that repaid the debt', () => {
    const schedule = buildSacSchedule({
      principalCents: 150_000,
      monthlyRate: 0,
      months: 15,
      extraMonthlyCents: 5_000,
    })

    expect(buildInterestSplit(schedule, 15).periods[0]).toEqual({
      period: 1,
      interestCents: 0,
      repaidCents: 15_000,
    })
  })
})
