import { describe, expect, it } from 'vitest'
import { dueDate } from './business-days'
import { DEFAULT_WORK_WEEK } from './vacation-rules'
import { paymentExplanation, startMessage, vacationSummary } from './vacation-summary'
import { DEFAULT_PROFILE } from './worker-profile'

const date = (year: number, month: number, day: number) => ({ year, month, day })

const state = {
  ...DEFAULT_PROFILE,
  start: date(2027, 5, 3),
  days: 9,
  soldDays: 0,
  advanceThirteenth: false,
}

describe('vacationSummary', () => {
  it('puts the money and the dates of the same vacation together', () => {
    const { pay, dates } = vacationSummary(state)

    expect(pay.receipt.netCents).toBe(184_431)
    expect(dates.paymentDue.date).toEqual(date(2027, 4, 30))
    expect(dates.returnDate).toEqual(date(2027, 5, 12))
  })

  it.each([
    [date(2027, 5, 3), 2026],
    [date(2026, 5, 4), null],
    // Pago em 2026, mas o salário de janeiro é de 2027.
    [date(2026, 12, 28), 2026],
  ])('says which tables stood in for a vacation starting on %o', (start, year) => {
    expect(vacationSummary({ ...state, start }).fallbackTableYear).toBe(year)
  })
})

describe('startMessage', () => {
  const start = date(2027, 5, 3)

  it('confirms the day that became the start', () => {
    expect(startMessage(start, start, DEFAULT_WORK_WEEK)).toBe('Início escolhido: segunda, 03/05.')
  })

  it('gives the reason of a refused day', () => {
    expect(startMessage(date(2027, 5, 14), start, DEFAULT_WORK_WEEK)).toBe(
      'Não pode começar na sexta: o domingo (repouso) é daqui a 2 dias.',
    )
  })

  it('invites to pick again a day that became allowed after being picked', () => {
    expect(startMessage(date(2027, 5, 14), start, { paidRestDays: [3], otherDaysOff: [] })).toBe(
      'Dá para começar na data de 14/05: toque nela para escolher.',
    )
  })
})

describe('paymentExplanation', () => {
  it('only states the rule when the deadline is a business day', () => {
    expect(paymentExplanation(dueDate(date(2027, 6, 4)))).toBe(
      'A lei manda pagar até 2 dias antes do início.',
    )
  })

  it.each([
    [date(2027, 5, 1), '(01/05). Como cai em feriado e sábado'],
    [date(2027, 5, 9), '(09/05). Como cai em domingo'],
    [date(2027, 4, 21), '(21/04). Como cai em feriado'],
  ])('explains why %o was moved back', (legal, text) => {
    expect(paymentExplanation(dueDate(legal))).toContain(text)
  })
})
