import { describe, expect, it } from 'vitest'
import { inssContribution } from './inss'
import { irrfWithholding, type IrrfInput } from './irrf'
import { TAX_TABLES_2026 } from './tax-tables/2026'

const withholding = (input: Partial<IrrfInput> & Pick<IrrfInput, 'grossCents'>) =>
  irrfWithholding({ inssCents: 0, dependents: 0, kind: 'monthly', ...input }, TAX_TABLES_2026.irrf)

const withInss = (grossCents: number) => ({
  grossCents,
  inssCents: inssContribution(grossCents, TAX_TABLES_2026.inss),
})

describe('irrfWithholding', () => {
  // Exemplos da Receita Federal e do SIPEC para a Lei 15.270/2025. O INSS deles é o da tabela de
  // 2025, por isso entra pronto, sem recalcular.
  // https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/exemplos-de-aplicacao-da-lei-15-270-2025
  it.each([
    [303_600, 25_773, 0],
    [400_000, 37_341, 0],
    [500_000, 50_960, 0],
    [500_001, 50_960, 0],
    [525_000, 54_460, 8_953],
    [600_000, 64_960, 38_288],
    [735_000, 83_860, 88_191],
    [735_001, 83_860, 88_191],
    [760_720, 0, 101_627],
  ])('matches the official example for %i cents', (grossCents, inssCents, expected) => {
    expect(withholding({ grossCents, inssCents }).taxCents).toBe(expected)
  })

  it('zeroes the tax when the reduction covers it', () => {
    expect(withholding({ grossCents: 500_000, inssCents: 50_960 })).toEqual({
      baseCents: 439_280,
      usedSimplifiedDeduction: true,
      tableTaxCents: 31_289,
      reductionCents: 31_289,
      taxCents: 0,
    })
  })

  it('applies a partial reduction computed on the gross income, not on the base', () => {
    expect(withholding({ grossCents: 600_000, inssCents: 64_960 })).toEqual({
      baseCents: 535_040,
      usedSimplifiedDeduction: false,
      tableTaxCents: 56_263,
      reductionCents: 17_975,
      taxCents: 38_288,
    })
  })

  it('gives no reduction above the limit', () => {
    expect(withholding({ grossCents: 760_720 })).toEqual({
      baseCents: 700_000,
      usedSimplifiedDeduction: true,
      tableTaxCents: 101_627,
      reductionCents: 0,
      taxCents: 101_627,
    })
  })

  it('never reduces more than the table tax', () => {
    const result = withholding({ grossCents: 400_000, inssCents: 37_341 })

    expect(result.tableTaxCents).toBe(11_476)
    expect(result.reductionCents).toBe(11_476)
  })

  it.each([
    [600_000, 0, 38_510],
    [600_000, 2, 28_083],
    [1_000_000, 0, 156_955],
  ])(
    'matches the thirteenth salary of %i cents with %i dependents',
    (grossCents, dependents, expected) => {
      const result = withholding({ ...withInss(grossCents), dependents, kind: 'thirteenth' })

      expect(result.taxCents).toBe(expected)
    },
  )

  it('uses the simplified deduction only when it beats INSS plus dependents', () => {
    // R$ 417,61 + R$ 189,59 = R$ 607,20, o próprio desconto simplificado.
    const tie = withholding({ grossCents: 600_000, inssCents: 41_761, dependents: 1 })
    const below = withholding({ grossCents: 600_000, inssCents: 41_760, dependents: 1 })

    expect(tie).toMatchObject({ baseCents: 539_280, usedSimplifiedDeduction: false })
    expect(below).toMatchObject({ baseCents: 539_280, usedSimplifiedDeduction: true })
  })

  it('adds alimony to the legal deductions', () => {
    const result = withholding({ ...withInss(600_000), alimonyCents: 120_000 })

    expect(result).toMatchObject({
      baseCents: 415_849,
      usedSimplifiedDeduction: false,
      taxCents: 8_042,
    })
  })

  it('keeps the base at zero when the deductions are larger than the income', () => {
    expect(withholding({ grossCents: 50_000 })).toMatchObject({ baseCents: 0, taxCents: 0 })
  })

  it.each([
    [502_000, 0, 716],
    [503_000, 1_074, 1_074],
  ])('handles a small tax on %i cents', (grossCents, monthly, thirteenth) => {
    expect(withholding(withInss(grossCents)).taxCents).toBe(monthly)
    expect(withholding({ ...withInss(grossCents), kind: 'thirteenth' }).taxCents).toBe(thirteenth)
  })

  // INSS escolhido para o imposto cair exatamente em R$ 10,00 e em R$ 10,01.
  it.each([
    [215_449, 0, 1_000],
    [215_445, 1_001, 1_001],
  ])('waives up to R$ 10,00, inclusive (INSS %i)', (inssCents, monthly, thirteenth) => {
    const input = { grossCents: 600_000, inssCents }

    expect(withholding(input).taxCents).toBe(monthly)
    expect(withholding({ ...input, kind: 'thirteenth' }).taxCents).toBe(thirteenth)
  })

  it.each(['monthly', 'thirteenth'] as const)('never decreases as the %s income grows', (kind) => {
    let previous = 0

    for (let grossCents = 0; grossCents <= 1_000_000; grossCents += 97) {
      const { taxCents } = withholding({ ...withInss(grossCents), kind })

      expect(taxCents).toBeGreaterThanOrEqual(previous)
      previous = taxCents
    }
  })

  it.each([
    { grossCents: -1 },
    { grossCents: 100.5 },
    { grossCents: Number.NaN },
    { grossCents: 100_000, inssCents: -1 },
    { grossCents: 100_000, dependents: 1.5 },
    { grossCents: 100_000, dependents: -1 },
    { grossCents: 100_000, alimonyCents: -1 },
  ])('rejects %o', (input) => {
    expect(() => withholding(input)).toThrow(RangeError)
  })
})
