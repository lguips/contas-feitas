import { describe, expect, it } from 'vitest'
import { formatPlainDate, parsePlainDate } from '@/shared/core/dates'
import { thirteenthSalary, type ThirteenthInput } from './thirteenth'

const base: ThirteenthInput = {
  year: 2026,
  salaryCents: 500_000,
  averageExtrasCents: 0,
  hiredOn: null,
  monthsLostToAbsences: [],
  dependents: 0,
  firstPaidWithVacation: false,
}

const calculate = (input: Partial<ThirteenthInput> = {}) => thirteenthSalary({ ...base, ...input })

const hired = (date: string) => ({ hiredOn: parsePlainDate(date) })

describe('thirteenthSalary', () => {
  it.each([
    ['T1', 300_000, 0, null, 12, 300_000, 150_000, 24_860, 0, 125_140],
    ['T2', 500_000, 0, null, 12, 500_000, 250_000, 50_151, 0, 199_849],
    ['T3', 600_000, 0, null, 12, 600_000, 300_000, 64_151, 38_510, 197_339],
    ['T4', 600_000, 2, null, 12, 600_000, 300_000, 64_151, 28_083, 207_766],
    ['T5', 1_000_000, 0, null, 12, 1_000_000, 500_000, 98_809, 156_955, 244_236],
    ['T6', 500_000, 0, '2026-03-10', 10, 416_667, 187_500, 38_860, 0, 190_307],
    ['T7', 500_000, 0, '2026-03-20', 9, 375_000, 166_667, 33_860, 0, 174_473],
  ])(
    'matches the hand-calculated case %s',
    (_, salaryCents, dependents, date, months, gross, first, inss, irrf, second) => {
      const result = calculate({
        salaryCents,
        dependents,
        hiredOn: date ? parsePlainDate(date) : null,
      })

      expect(result).toMatchObject({
        months,
        grossCents: gross,
        firstInstallment: { amountCents: first },
        secondInstallment: { inssCents: inss, irrfCents: irrf, netCents: second },
        netCents: first + second,
      })
    },
  )

  it.each([
    ['2026-01-15', 12],
    ['2026-03-17', 10],
    ['2026-03-18', 9],
    ['2026-05-10', 8],
    ['2026-02-14', 11],
    ['2026-02-15', 10],
    ['2028-02-15', 11],
    ['2026-12-17', 1],
    ['2026-12-18', 0],
  ])('counts a month with 15 days or more when hired on %s', (date, months) => {
    const year = Number(date.slice(0, 4))

    expect(calculate({ year, ...hired(date) }).months).toBe(months)
  })

  it('counts the full year for someone hired in an earlier year', () => {
    expect(calculate(hired('2025-12-31'))).toEqual(calculate())
  })

  it('gives nothing to someone hired after the year', () => {
    expect(calculate(hired('2027-01-04'))).toMatchObject({ months: 0, grossCents: 0, netCents: 0 })
  })

  // 17/03 deixa exatamente 15 dias em março: o mês vale no 13º, mas não na 1ª parcela.
  it.each([
    ['2026-03-16', 187_500],
    ['2026-03-17', 166_667],
  ])('asks for more than 15 days in the advance when hired on %s', (date, expected) => {
    const result = calculate(hired(date))

    expect(result.months).toBe(10)
    expect(result.firstInstallment.amountCents).toBe(expected)
  })

  it('advances one twelfth of the half per month to someone hired in January', () => {
    expect(calculate(hired('2026-01-02')).firstInstallment.amountCents).toBe(229_167)
  })

  it('leaves everything for the second installment when hired in December', () => {
    const result = calculate(hired('2026-12-01'))

    expect(result.firstInstallment.amountCents).toBe(0)
    expect(result.secondInstallment.netCents).toBe(result.netCents)
  })

  it('drops the months lost to absences from the total and from the advance', () => {
    const result = calculate({ monthsLostToAbsences: [3, 7] })

    expect(result).toMatchObject({ months: 10, grossCents: 416_667 })
    expect(result.firstInstallment.amountCents).toBe(187_500)
  })

  it('keeps half of the salary as the advance when only December is lost', () => {
    const result = calculate({ monthsLostToAbsences: [12] })

    expect(result.months).toBe(11)
    expect(result.firstInstallment.amountCents).toBe(250_000)
  })

  it('does not drop the same month twice', () => {
    const result = calculate({ ...hired('2026-03-20'), monthsLostToAbsences: [3, 5, 5] })

    expect(result.months).toBe(8)
  })

  it('adds the average extras to the salary', () => {
    const result = calculate({ salaryCents: 400_000, averageExtrasCents: 100_000 })

    expect(result).toEqual(calculate({ salaryCents: 500_000 }))
  })

  it('has no date left for an advance already paid with the vacation', () => {
    const result = calculate({ firstPaidWithVacation: true })

    expect(result.firstInstallment).toEqual({ amountCents: 250_000, due: null })
    expect(result.secondInstallment).toEqual(calculate().secondInstallment)
  })

  it.each([
    [2026, '2026-11-30', '2026-12-18'],
    [2027, '2027-11-30', '2027-12-20'],
  ])('moves the deadlines of %i to business days', (year, first, second) => {
    const result = calculate({ year })

    expect(formatPlainDate(result.firstInstallment.due!.date)).toBe(first)
    expect(formatPlainDate(result.secondInstallment.due.date)).toBe(second)
  })

  it('says which year the tax tables are from', () => {
    expect(calculate({ year: 2027 }).taxTableYear).toBe(2026)
  })

  it.each([
    {},
    { salaryCents: 162_100 },
    { salaryCents: 10_000_000, dependents: 3 },
    { monthsLostToAbsences: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12] },
    { salaryCents: 10_000_000, monthsLostToAbsences: [12] },
    { salaryCents: 123_457, ...hired('2026-08-14') },
  ])('splits the net value into two non-negative installments for %o', (input) => {
    const { firstInstallment, secondInstallment, grossCents, netCents } = calculate(input)
    const { inssCents, irrfCents } = secondInstallment

    expect(firstInstallment.amountCents + secondInstallment.netCents).toBe(netCents)
    expect(netCents).toBe(grossCents - inssCents - irrfCents)
    expect(firstInstallment.amountCents).toBeGreaterThanOrEqual(0)
    expect(secondInstallment.netCents).toBeGreaterThanOrEqual(0)
  })

  it.each([
    { salaryCents: -1 },
    { salaryCents: 100.5 },
    { averageExtrasCents: -1 },
    { monthsLostToAbsences: [0] },
    { monthsLostToAbsences: [13] },
    { monthsLostToAbsences: [1.5] },
    { dependents: -1 },
    { year: 2025 },
  ])('rejects %o', (input) => {
    expect(() => calculate(input)).toThrow(RangeError)
  })
})
