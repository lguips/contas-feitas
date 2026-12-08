import { describe, expect, it } from 'vitest'
import { netSalary, type NetSalaryInput } from './net-salary'

const calculate = (input: Partial<NetSalaryInput> & Pick<NetSalaryInput, 'salaryCents'>) =>
  netSalary({
    year: 2026,
    averageExtrasCents: 0,
    dependents: 0,
    alimonyCents: 0,
    transitCostCents: 0,
    otherDeductionsCents: 0,
    ...input,
  })

const L11 = {
  salaryCents: 1_000_000,
  dependents: 1,
  alimonyCents: 150_000,
  transitCostCents: 20_000,
  otherDeductionsCents: 35_000,
}

// Calculados à mão e conferidos por um script separado, com frações exatas.
const REFERENCE_CASES = [
  ['L1', { salaryCents: 162_100 }, 12_158, 0, 0, 149_942, 12_968, 0],
  ['L2', { salaryCents: 300_000 }, 24_860, 0, 0, 275_140, 24_000, 0],
  ['L3', { salaryCents: 500_000 }, 50_151, 0, 0, 449_849, 40_000, 0],
  ['L4', { salaryCents: 600_000 }, 64_151, 38_510, 0, 497_339, 48_000, 0.0642],
  ['L5', { salaryCents: 1_000_000 }, 98_809, 156_955, 0, 744_236, 80_000, 0.157],
  ['L6', { salaryCents: 600_000, dependents: 2 }, 64_151, 28_083, 0, 507_766, 48_000, 0.0468],
  [
    'L7',
    { salaryCents: 600_000, alimonyCents: 120_000 },
    64_151,
    8_042,
    0,
    407_807,
    48_000,
    0.0134,
  ],
  ['L8', { salaryCents: 300_000, transitCostCents: 30_000 }, 24_860, 0, 18_000, 257_140, 24_000, 0],
  ['L9', { salaryCents: 300_000, transitCostCents: 12_000 }, 24_860, 0, 12_000, 263_140, 24_000, 0],
  [
    'L10',
    { salaryCents: 300_000, averageExtrasCents: 60_000, transitCostCents: 30_000 },
    32_060,
    0,
    18_000,
    309_940,
    28_800,
    0,
  ],
  ['L11', L11, 98_809, 110_491, 20_000, 585_700, 80_000, 0.1105],
  ['L12', { salaryCents: 502_793 }, 50_542, 0, 0, 452_251, 40_223, 0],
  ['L13', { salaryCents: 502_794 }, 50_543, 1_001, 0, 451_250, 40_224, 0.002],
] as const

describe('netSalary', () => {
  it.each(REFERENCE_CASES)(
    'matches reference case %s',
    (_, input, inssCents, irrfCents, transitCents, netCents, fgtsCents, effectiveIrrfRate) => {
      const result = calculate(input)

      expect(result.inssCents).toBe(inssCents)
      expect(result.irrf.taxCents).toBe(irrfCents)
      expect(result.transitCents).toBe(transitCents)
      expect(result.netCents).toBe(netCents)
      expect(result.fgtsCents).toBe(fgtsCents)
      expect(result.effectiveIrrfRate).toBe(effectiveIrrfRate)
    },
  )

  it.each([
    ['L3', { salaryCents: 500_000 }, 439_280, true, 31_289, 31_289, 0],
    ['L4', { salaryCents: 600_000 }, 535_849, false, 56_485, 17_975, 38_510],
    ['L5', { salaryCents: 1_000_000 }, 901_191, false, 156_955, 0, 156_955],
    ['L6', { salaryCents: 600_000, dependents: 2 }, 497_931, false, 46_058, 17_975, 28_083],
    ['L7', { salaryCents: 600_000, alimonyCents: 120_000 }, 415_849, false, 26_017, 17_975, 8_042],
    ['L10', { salaryCents: 300_000, averageExtrasCents: 60_000 }, 299_280, true, 5_476, 5_476, 0],
    ['L11', L11, 732_232, false, 110_491, 0, 110_491],
    ['L13', { salaryCents: 502_794 }, 442_074, true, 31_918, 30_917, 1_001],
  ] as const)(
    'explains the income tax of reference case %s',
    (_, input, baseCents, usedSimplifiedDeduction, tableTaxCents, reductionCents, taxCents) => {
      expect(calculate(input).irrf).toEqual({
        baseCents,
        usedSimplifiedDeduction,
        tableTaxCents,
        reductionCents,
        taxCents,
      })
    },
  )

  it('lists the INSS of each bracket, adding up to the total', () => {
    const result = calculate({ salaryCents: 600_000 })

    expect(result.inssSlices.map((slice) => slice.contributionCents)).toEqual([
      12_158, 11_536, 17_417, 23_040,
    ])
    expect(result.inssCents).toBe(64_151)
  })

  it('adds the extras to the gross income', () => {
    const result = calculate({ salaryCents: 300_000, averageExtrasCents: 60_000 })

    expect(result.grossCents).toBe(360_000)
  })

  it('takes every deduction out of the gross income', () => {
    const result = calculate(L11)

    // INSS, IR, vale-transporte, pensão e outros descontos.
    expect(result.totalDeductionsCents).toBe(98_809 + 110_491 + 20_000 + 150_000 + 35_000)
    expect(result.netCents).toBe(result.grossCents - result.totalDeductionsCents)
  })

  it('rounds the 6% of the transit voucher to the cent', () => {
    // 6% de R$ 1.621,25 são R$ 97,275.
    expect(calculate({ salaryCents: 162_125, transitCostCents: 50_000 }).transitCents).toBe(9_728)
  })

  it('lets the net go negative when the other deductions are larger than what is left', () => {
    expect(calculate({ salaryCents: 100_000, otherDeductionsCents: 200_000 }).netCents).toBe(
      -107_500,
    )
  })

  it('has nothing to pay or to rate on a zero salary', () => {
    const result = calculate({ salaryCents: 0, transitCostCents: 10_000 })

    expect(result).toMatchObject({ netCents: 0, transitCents: 0, effectiveIrrfRate: 0 })
  })

  it('uses the latest table for a year that has none yet', () => {
    expect(calculate({ salaryCents: 600_000, year: 2027 }).taxTableYear).toBe(2026)
  })

  it.each<Partial<NetSalaryInput>>([
    { year: 2025 },
    { salaryCents: -1 },
    { salaryCents: 100.5 },
    { averageExtrasCents: -1 },
    { dependents: -1 },
    { alimonyCents: -1 },
    { transitCostCents: -1 },
    { otherDeductionsCents: Number.NaN },
  ])('rejects %o', (input) => {
    expect(() => calculate({ salaryCents: 300_000, ...input })).toThrow(RangeError)
  })
})
