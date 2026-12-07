import { describe, expect, it } from 'vitest'
import { parsePlainDate } from '@/shared/core/dates'
import { canAdvanceThirteenth, vacationPay, type VacationPayInput } from './vacation-pay'

const on = (text: string) => parsePlainDate(text)!

const base: VacationPayInput = {
  salaryCents: 500_000,
  averageExtrasCents: 0,
  start: on('2027-06-01'),
  days: 30,
  soldDays: 0,
  dependents: 0,
  advanceThirteenth: false,
}

const calculate = (input: Partial<VacationPayInput> = {}) => vacationPay({ ...base, ...input })

describe('vacationPay', () => {
  it.each([
    // caso, salário, início, dias, vendidos, férias, 1/3, abono, 1/3 do abono, INSS, IR, líquido
    ['V1', 500_000, '2027-06-01', 30, 0, 500_000, 166_667, 0, 0, 73_485, 63_153, 530_029],
    ['V2', 500_000, '2027-06-01', 20, 10, 333_333, 111_111, 166_667, 55_556, 42_374, 0, 624_293],
    ['V3', 500_000, '2027-05-03', 9, 0, 150_000, 50_000, 0, 0, 15_569, 0, 184_431],
    [
      'V4',
      600_000,
      '2027-06-01',
      20,
      10,
      400_000,
      133_333,
      200_000,
      66_667,
      54_818,
      39_454,
      705_728,
    ],
    ['V5', 1_000_000, '2027-06-01', 30, 0, 1_000_000, 333_333, 0, 0, 98_809, 248_621, 985_903],
    ['V6', 600_000, '2027-05-24', 14, 0, 280_000, 93_333, 0, 0, 28_768, 0, 344_565],
  ])(
    'matches the receipt of the hand-calculated case %s',
    (_, salaryCents, start, days, soldDays, vacation, third, sold, soldThird, inss, irrf, net) => {
      const { receipt } = calculate({ salaryCents, start: on(start), days, soldDays })

      expect(receipt).toEqual({
        vacationCents: vacation,
        vacationThirdCents: third,
        soldDaysCents: sold,
        soldThirdCents: soldThird,
        thirteenthAdvanceCents: 0,
        grossCents: vacation + third + sold + soldThird,
        inssCents: inss,
        irrfCents: irrf,
        netCents: net,
      })
    },
  )

  it.each([
    // caso, salário, início, dias, vendidos, mês, trabalhados, salário do mês, INSS, IR, líquido
    ['V1', 500_000, '2027-06-01', 30, 0, 6, 0, 0, 0, 0, 0],
    ['V2', 500_000, '2027-06-01', 20, 10, 6, 10, 166_667, 23_333, 0, 143_334],
    ['V3', 500_000, '2027-05-03', 9, 0, 5, 22, 354_839, 42_260, 0, 312_579],
    ['V4', 600_000, '2027-06-01', 20, 10, 6, 10, 200_000, 28_000, 0, 172_000],
    ['V6 (May)', 600_000, '2027-05-24', 14, 0, 5, 23, 445_161, 55_573, 0, 389_588],
    ['V6 (June)', 600_000, '2027-05-24', 14, 0, 6, 24, 480_000, 57_751, 0, 422_249],
  ])(
    'matches the paycheck of the hand-calculated case %s',
    (_, salaryCents, start, days, soldDays, month, workedDays, salary, inss, irrf, net) => {
      const { paychecks } = calculate({ salaryCents, start: on(start), days, soldDays })

      expect(paychecks.find((paycheck) => paycheck.month === month)).toMatchObject({
        year: 2027,
        workedDays,
        salaryCents: salary,
        inssCents: inss,
        irrfCents: irrf,
        netCents: net,
      })
    },
  )

  it('splits the vacation by month, leaving the remaining cents in the last one', () => {
    const { paychecks } = calculate({ salaryCents: 600_000, start: on('2027-05-24'), days: 14 })

    expect(paychecks).toMatchObject([
      { month: 5, vacationDays: 8, vacationCents: 160_000, vacationThirdCents: 53_333 },
      { month: 6, vacationDays: 6, vacationCents: 120_000, vacationThirdCents: 40_000 },
    ])
  })

  it('reaches three months when February is in the middle', () => {
    const { receipt, paychecks } = calculate({ start: on('2030-01-31') })

    expect(paychecks.map((paycheck) => paycheck.vacationDays)).toEqual([1, 28, 1])
    expect(paychecks.reduce((sum, paycheck) => sum + paycheck.vacationCents, 0)).toBe(
      receipt.vacationCents,
    )
    expect(paychecks.reduce((sum, paycheck) => sum + paycheck.vacationThirdCents, 0)).toBe(
      receipt.vacationThirdCents,
    )
  })

  it('carries the vacation into the next year', () => {
    const { paychecks } = calculate({ start: on('2027-12-20'), days: 20 })

    expect(paychecks).toMatchObject([
      { year: 2027, month: 12, vacationDays: 12 },
      { year: 2028, month: 1, vacationDays: 8 },
    ])
  })

  it('adds the average of extras to the vacation but not to the worked days', () => {
    const { receipt, paychecks } = calculate({
      salaryCents: 400_000,
      averageExtrasCents: 100_000,
      days: 20,
    })

    expect(receipt.vacationCents).toBe(333_333)
    expect(paychecks[0]!.salaryCents).toBe(133_333)
  })

  it('deducts dependents from the income tax of the receipt', () => {
    const without = calculate({ salaryCents: 600_000 }).receipt
    const withTwo = calculate({ salaryCents: 600_000, dependents: 2 }).receipt

    expect(withTwo.irrfCents).toBeLessThan(without.irrfCents)
  })

  it('pays half the salary as the thirteenth advance, with no deductions on it', () => {
    const without = calculate().receipt
    const advanced = calculate({ advanceThirteenth: true }).receipt

    expect(advanced).toEqual({
      ...without,
      thirteenthAdvanceCents: 250_000,
      grossCents: without.grossCents + 250_000,
      netCents: without.netCents + 250_000,
    })
  })

  it.each(['2027-01-11', '2027-12-06'])(
    'leaves the thirteenth advance out of a vacation starting on %s',
    (start) => {
      const { receipt } = calculate({ start: on(start), advanceThirteenth: true })

      expect(receipt.thirteenthAdvanceCents).toBe(0)
    },
  )

  it('uses the latest tables for a year that has none yet', () => {
    expect(calculate().taxTableYear).toBe(2026)
  })

  it.each([
    ['salaryCents', { salaryCents: -1 }],
    ['averageExtrasCents', { averageExtrasCents: 0.5 }],
    ['days', { days: 0 }],
    ['days', { days: 31 }],
    ['soldDays', { days: 19, soldDays: 11 }],
    ['soldDays', { days: 20, soldDays: -1 }],
    ['days plus soldDays', { days: 25, soldDays: 10 }],
    ['dependents', { dependents: -1 }],
  ])('rejects an impossible %s', (_, input) => {
    expect(() => calculate(input)).toThrow(RangeError)
  })
})

describe('canAdvanceThirteenth', () => {
  it.each([
    ['2027-01-31', false],
    ['2027-02-01', true],
    ['2027-11-30', true],
    ['2027-12-01', false],
  ])('answers for a vacation starting on %s', (start, expected) => {
    expect(canAdvanceThirteenth(on(start))).toBe(expected)
  })
})
