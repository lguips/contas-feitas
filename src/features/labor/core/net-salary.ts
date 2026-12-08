/**
 * Quanto do salário do mês chega à conta.
 * IR, Lei 9.250/1995, art. 4º: https://www.planalto.gov.br/ccivil_03/leis/l9250.htm
 * Vale-transporte, Lei 7.418/1985, art. 4º: https://www.planalto.gov.br/ccivil_03/leis/l7418.htm
 * e Decreto 10.854/2021, arts. 114 e 117:
 * https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/decreto/d10854.htm
 * FGTS, Lei 8.036/1990, art. 15: https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm
 */
import { roundHalfUp } from '@/shared/core/money'
import { inssByBracket, type InssSlice } from './inss'
import { irrfWithholding, type IrrfWithholding } from './irrf'
import { taxTablesFor } from './tax-tables'

const TRANSIT_MAX_PERCENT = 6
const FGTS_PERCENT = 8
const BASIS_POINTS = 10_000

export interface NetSalaryInput {
  /** Ano do pagamento, que escolhe as tabelas de INSS e IR. */
  readonly year: number
  /** Salário básico mensal. */
  readonly salaryCents: number
  /** Média mensal de horas extras, comissões e outros adicionais. */
  readonly averageExtrasCents: number
  readonly dependents: number
  /** Pensão alimentícia fixada por decisão judicial, acordo homologado ou escritura pública. */
  readonly alimonyCents: number
  /** Quanto custa o vale-transporte do mês; zero para quem não usa. */
  readonly transitCostCents: number
  /** Descontos que não mudam INSS nem IR, como plano de saúde e vale-refeição. */
  readonly otherDeductionsCents: number
}

export interface NetSalary {
  /** Salário mais a média de adicionais. */
  readonly grossCents: number
  readonly inssCents: number
  /** O INSS faixa a faixa; as linhas somam `inssCents`. */
  readonly inssSlices: readonly InssSlice[]
  /** O IR retido (`taxCents`) e a conta que leva até ele. */
  readonly irrf: IrrfWithholding
  /** A parte do vale-transporte descontada do salário. */
  readonly transitCents: number
  readonly alimonyCents: number
  readonly otherDeductionsCents: number
  readonly totalDeductionsCents: number
  /** Fica negativo se a pensão e os outros descontos passarem do que sobra. */
  readonly netCents: number
  /** IR ÷ rendimento bruto, em decimal, com duas casas na porcentagem. */
  readonly effectiveIrrfRate: number
  /** Depositado pelo empregador: não sai do salário nem entra no líquido. */
  readonly fgtsCents: number
  /** Ano das tabelas de INSS e IR usadas. */
  readonly taxTableYear: number
}

/**
 * Salário líquido do mês: rendimento bruto (salário + adicionais) menos INSS, IR, vale-transporte,
 * pensão e outros descontos. A pensão sai do líquido e também reduz a base do IR; o vale-transporte
 * e os outros descontos não mexem na base de nenhum imposto.
 *
 * O vale-transporte custa ao empregado até 6% do salário básico, sem os adicionais, e nunca mais
 * que o próprio custo.
 */
export function netSalary(input: NetSalaryInput): NetSalary {
  const { year, salaryCents, averageExtrasCents, dependents } = input
  const { alimonyCents, transitCostCents, otherDeductionsCents } = input

  assertInput(input)

  const { tables } = taxTablesFor(year)
  const grossCents = salaryCents + averageExtrasCents
  const inssSlices = inssByBracket(grossCents, tables.inss)
  const inssCents = inssSlices.reduce((sum, slice) => sum + slice.contributionCents, 0)
  const irrf = irrfWithholding(
    { grossCents, inssCents, dependents, alimonyCents, kind: 'monthly' },
    tables.irrf,
  )

  const transitCents = Math.min(
    transitCostCents,
    roundHalfUp((salaryCents * TRANSIT_MAX_PERCENT) / 100),
  )
  const totalDeductionsCents =
    inssCents + irrf.taxCents + transitCents + alimonyCents + otherDeductionsCents

  return {
    grossCents,
    inssCents,
    inssSlices,
    irrf,
    transitCents,
    alimonyCents,
    otherDeductionsCents,
    totalDeductionsCents,
    netCents: grossCents - totalDeductionsCents,
    effectiveIrrfRate:
      grossCents === 0
        ? 0
        : roundHalfUp((irrf.taxCents * BASIS_POINTS) / grossCents) / BASIS_POINTS,
    fgtsCents: roundHalfUp((grossCents * FGTS_PERCENT) / 100),
    taxTableYear: tables.year,
  }
}

// Os dependentes e a pensão são conferidos pelo cálculo do IR, e o ano, pela escolha da tabela.
function assertInput(input: NetSalaryInput): void {
  const { salaryCents, averageExtrasCents, transitCostCents, otherDeductionsCents } = input
  const amounts = { salaryCents, averageExtrasCents, transitCostCents, otherDeductionsCents }

  for (const [name, value] of Object.entries(amounts)) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`${name} must be a non-negative integer, got ${value}`)
    }
  }
}
