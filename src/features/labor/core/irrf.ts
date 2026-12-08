import { roundHalfUp } from '@/shared/core/money'
import type { IrrfReduction, IrrfTable } from './tax-tables/types'

// Nos rendimentos que entram no ajuste anual, imposto de até R$ 10,00 não é retido
// (IN RFB 1.500/2014, art. 61).
const WAIVED_UP_TO_CENTS = 1_000

export interface IrrfInput {
  /** Rendimento tributável deste cálculo: salário do mês, férias com 1/3 ou o 13º inteiro. */
  readonly grossCents: number
  /** INSS descontado deste mesmo rendimento. */
  readonly inssCents: number
  readonly dependents: number
  /** Pensão alimentícia que deduz da base (Lei 9.250/1995, art. 4º, II). */
  readonly alimonyCents?: number
  /** Salário e férias são `monthly`. O 13º é tributado só na fonte e é retido por menor que seja. */
  readonly kind: 'monthly' | 'thirteenth'
}

export interface IrrfWithholding {
  /** Rendimento menos as deduções: é o que entra na tabela progressiva. */
  readonly baseCents: number
  /** O desconto simplificado era maior que as deduções legais e entrou no lugar delas. */
  readonly usedSimplifiedDeduction: boolean
  /** Imposto da tabela, antes da redução. */
  readonly tableTaxCents: number
  /** Redução aplicada, nunca maior que o imposto da tabela. */
  readonly reductionCents: number
  /** Valor retido. */
  readonly taxCents: number
}

/**
 * Imposto de renda retido na fonte. A base é o rendimento menos o que for maior: o INSS mais os
 * dependentes e a pensão, ou o desconto simplificado (Lei 9.250/1995, art. 4º, § 2º).
 * Sobre o imposto da tabela entra a redução da Lei 15.270/2025.
 *
 * Vale para um rendimento por vez: o 13º e as férias são calculados em separado do salário.
 */
export function irrfWithholding(input: IrrfInput, table: IrrfTable): IrrfWithholding {
  const { grossCents, inssCents, dependents, alimonyCents = 0, kind } = input

  assertNonNegativeInteger('grossCents', grossCents)
  assertNonNegativeInteger('inssCents', inssCents)
  assertNonNegativeInteger('dependents', dependents)
  assertNonNegativeInteger('alimonyCents', alimonyCents)

  const legalDeductionCents = inssCents + dependents * table.dependentDeductionCents + alimonyCents
  const usedSimplifiedDeduction = table.simplifiedDeductionCents > legalDeductionCents
  const deductionCents = Math.max(legalDeductionCents, table.simplifiedDeductionCents)
  const baseCents = Math.max(0, grossCents - deductionCents)

  const tableTaxCents = taxByBracket(baseCents, table)
  const reductionCents = Math.min(tableTaxCents, reductionFor(grossCents, table.reduction))

  const dueCents = tableTaxCents - reductionCents
  const isWaived = kind === 'monthly' && dueCents <= WAIVED_UP_TO_CENTS

  return {
    baseCents,
    usedSimplifiedDeduction,
    tableTaxCents,
    reductionCents,
    taxCents: isWaived ? 0 : dueCents,
  }
}

// Ao contrário do INSS, a alíquota da faixa incide sobre a base inteira, e a parcela a deduzir
// desconta o que as faixas de baixo cobrariam a menos.
function taxByBracket(baseCents: number, { brackets }: IrrfTable): number {
  // A última faixa não tem teto, então sempre há uma que serve.
  const { rate, deductionCents } = brackets.find(({ upToCents }) => baseCents <= upToCents)!

  return Math.max(0, roundHalfUp(baseCents * rate) - deductionCents)
}

// A faixa da redução é escolhida pelo rendimento bruto, não pela base.
function reductionFor(grossCents: number, reduction: IrrfReduction): number {
  if (grossCents <= reduction.fullUpToCents) return reduction.maxCents
  if (grossCents > reduction.partialUpToCents) return 0

  return reduction.partialBaseCents - roundHalfUp(reduction.partialRate * grossCents)
}

function assertNonNegativeInteger(name: string, value: number): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer, got ${value}`)
  }
}
