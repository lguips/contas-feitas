import { roundHalfUp } from '@/shared/core/money'
import type { IrrfBracket, IrrfReduction, IrrfTable } from './tax-tables/types'

// Nos rendimentos que entram no ajuste anual, imposto de até R$ 10,00 não é retido
// (IN RFB 1.500/2014, art. 61).
const WAIVED_UP_TO_CENTS = 1_000

export type ReductionZone = 'full' | 'partial' | 'none'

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

/** A faixa da tabela em que a base cai. */
export function irrfBracketFor(baseCents: number, { brackets }: IrrfTable): IrrfBracket {
  // A última faixa não tem teto, então sempre há uma que serve.
  return brackets.find(({ upToCents }) => baseCents <= upToCents)!
}

// Ao contrário do INSS, a alíquota da faixa incide sobre a base inteira, e a parcela a deduzir
// desconta o que as faixas de baixo cobrariam a menos.
function taxByBracket(baseCents: number, table: IrrfTable): number {
  const { rate, deductionCents } = irrfBracketFor(baseCents, table)

  return Math.max(0, roundHalfUp(baseCents * rate) - deductionCents)
}

/** Qual das três situações da redução vale para o rendimento bruto (não para a base). */
export function reductionZone(grossCents: number, reduction: IrrfReduction): ReductionZone {
  if (grossCents <= reduction.fullUpToCents) return 'full'

  return grossCents <= reduction.partialUpToCents ? 'partial' : 'none'
}

/** A redução que a lei dá ao rendimento, ainda sem o limite do imposto da tabela. */
export function reductionFor(grossCents: number, reduction: IrrfReduction): number {
  const zone = reductionZone(grossCents, reduction)

  if (zone === 'full') return reduction.maxCents
  if (zone === 'none') return 0

  return reduction.partialBaseCents - roundHalfUp(reduction.partialRate * grossCents)
}

function assertNonNegativeInteger(name: string, value: number): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer, got ${value}`)
  }
}
