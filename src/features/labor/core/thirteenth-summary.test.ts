import { describe, expect, it } from 'vitest'
import { thirteenthSummary } from './thirteenth-summary'
import type { ThirteenthState } from './validation'

const base: ThirteenthState = {
  year: 2026,
  salaryCents: 600_000,
  averageExtrasCents: 0,
  dependents: 0,
  hiredOn: null,
  monthsLostToAbsences: [],
  firstPaidWithVacation: false,
}

const summarize = (changes: Partial<ThirteenthState> = {}) =>
  thirteenthSummary({ ...base, ...changes })

describe('thirteenthSummary', () => {
  it('dates both installments, explaining the one that moved', () => {
    const { first, second } = summarize()

    expect(first).toEqual({
      when: 'até segunda, 30/11',
      note: 'Metade do 13º, sem INSS e sem IR.',
    })
    expect(second).toEqual({
      when: 'até sexta, 18/12',
      note: '20/12 cai num domingo: mostramos o dia útil anterior.',
    })
  })

  it('has nothing to explain when the dates are working days', () => {
    expect(summarize({ year: 2027 }).second).toEqual({ when: 'até segunda, 20/12', note: null })
  })

  it('does not call the advance half of the 13th when it is not', () => {
    const { first } = summarize({ hiredOn: { year: 2026, month: 3, day: 10 } })

    expect(first.note).toBe('Sem INSS e sem IR, contada pelos meses até novembro.')
  })

  it('has no date left for an advance paid with the vacation', () => {
    expect(summarize({ firstPaidWithVacation: true }).first).toEqual({
      when: 'já veio com as férias',
      note: 'Não há mais data a esperar.',
    })
  })

  it('says why there is no advance for a hire in December', () => {
    const { pay, first } = summarize({ hiredOn: { year: 2026, month: 12, day: 1 } })

    expect(pay.firstInstallment.amountCents).toBe(0)
    expect(first.when).toBe('sem adiantamento')
  })

  it('adds the average of extras to the monthly base', () => {
    expect(summarize({ averageExtrasCents: 50_000 }).monthlyCents).toBe(650_000)
  })

  it.each([
    [2026, null],
    [2027, 2026],
  ])('tells whether %i borrowed the tax tables of another year', (year, fallback) => {
    expect(summarize({ year }).fallbackTableYear).toBe(fallback)
  })
})
