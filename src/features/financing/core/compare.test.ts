import { describe, expect, it } from 'vitest'
import { calculateExtraSavings, compareInterest } from './compare'
import { buildPriceSchedule } from './price'
import { yearlyToMonthly } from './rates'
import { buildSacSchedule } from './sac'
import type { LoanInput } from './types'

// As duas tabelas de referência da seção 4 do PLANO.md.
const shortLoan = { principalCents: 100_000, monthlyRate: 0.01, months: 3 }
const realisticLoan = {
  principalCents: 30_000_000,
  monthlyRate: yearlyToMonthly(0.105),
  months: 360,
}

function compare(loan: LoanInput) {
  return compareInterest({ price: buildPriceSchedule(loan), sac: buildSacSchedule(loan) })
}

function savings(build: typeof buildPriceSchedule, loan: LoanInput) {
  return calculateExtraSavings({
    withoutExtra: build({ ...loan, extraMonthlyCents: 0 }),
    withExtra: build(loan),
  })
}

describe('compareInterest', () => {
  it.each([
    { name: '3-month table', loan: shortLoan, differenceCents: 7 },
    { name: 'real-world case', loan: realisticLoan, differenceCents: 19_743_757 },
  ])('says how much less interest SAC charges ($name)', ({ loan, differenceCents }) => {
    expect(compare(loan)).toEqual({ cheaperSystem: 'sac', differenceCents })
  })

  it('says Price is cheaper when a large monthly extra turns the comparison around', () => {
    const comparison = compare({ ...realisticLoan, extraMonthlyCents: 300_000 })

    expect(comparison).toEqual({ cheaperSystem: 'price', differenceCents: 89_148 })
  })

  it.each([
    { name: 'rate zero', loan: { ...shortLoan, monthlyRate: 0 } },
    { name: 'single month', loan: { ...shortLoan, months: 1 } },
  ])('has no cheaper system when both charge the same ($name)', ({ loan }) => {
    expect(compare(loan)).toEqual({ cheaperSystem: null, differenceCents: 0 })
  })
})

describe('calculateExtraSavings', () => {
  // Com R$ 100,00 de extra, o prazo continua em 3 meses, mas os juros caem.
  it.each([
    { system: 'Price', build: buildPriceSchedule, interestCents: 301 },
    { system: 'SAC', build: buildSacSchedule, interestCents: 300 },
  ])('matches the hand-calculated interest saved on $system', ({ build, interestCents }) => {
    const result = savings(build, { ...shortLoan, extraMonthlyCents: 10_000 })

    expect(result).toEqual({ interestCents, months: 0 })
  })

  it.each([
    { system: 'Price', build: buildPriceSchedule, interestCents: 1_007 },
    { system: 'SAC', build: buildSacSchedule, interestCents: 1_000 },
  ])('counts the months saved when $system is paid off early', ({ build, interestCents }) => {
    const result = savings(build, { ...shortLoan, extraMonthlyCents: shortLoan.principalCents })

    expect(result).toEqual({ interestCents, months: 2 })
  })

  it.each([
    { system: 'Price', build: buildPriceSchedule, interestCents: 55_142_383 },
    { system: 'SAC', build: buildSacSchedule, interestCents: 35_309_478 },
  ])('measures the savings of the real-world case on $system', ({ build, interestCents }) => {
    const loan = { ...realisticLoan, extraMonthlyCents: 300_000 }

    const result = savings(build, loan)

    expect(result.interestCents).toBe(interestCents)
    expect(result.months).toBe(360 - build(loan).months)
  })

  // A parcela arredondada quita esta Price no mês 418 mesmo sem extra: não é economia.
  it('saves nothing without extra, even when Price already ends before the term', () => {
    const loan = { principalCents: 100_000, monthlyRate: 0.01, months: 420 }

    expect(buildPriceSchedule(loan).months).toBe(418)
    expect(savings(buildPriceSchedule, loan)).toEqual({ interestCents: 0, months: 0 })
  })
})
