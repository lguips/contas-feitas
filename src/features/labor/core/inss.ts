import { roundHalfUp } from '@/shared/core/money'
import type { InssBracket } from './tax-tables/types'

const BASIS_POINTS = 10_000

export interface InssSlice extends InssBracket {
  /** Parte do salário que cai nesta faixa; zero se o salário não chega nela. */
  readonly sliceCents: number
  /** Quanto esta faixa acrescenta à contribuição. */
  readonly contributionCents: number
}

/**
 * Contribuição do empregado ao INSS: cada alíquota incide só sobre a parte do salário dentro da
 * sua faixa, e o que passa do teto não contribui. As faixas são somadas sem arredondar, e o total
 * é arredondado uma vez, no fim.
 *
 * Vale para um salário de contribuição por vez: o 13º é calculado em separado do salário do mês
 * (Decreto 3.048/1999, art. 214, §§ 6º e 7º).
 */
export function inssContribution(grossCents: number, brackets: readonly InssBracket[]): number {
  return inssByBracket(grossCents, brackets).reduce(
    (sum, slice) => sum + slice.contributionCents,
    0,
  )
}

/**
 * A mesma contribuição, faixa a faixa. Cada linha é o acumulado arredondado menos o anterior, para
 * a soma das linhas fechar com o total: arredondar cada faixa sozinha pode sobrar 1 centavo.
 */
export function inssByBracket(grossCents: number, brackets: readonly InssBracket[]): InssSlice[] {
  if (!Number.isInteger(grossCents) || grossCents < 0) {
    throw new RangeError(`grossCents must be a non-negative integer, got ${grossCents}`)
  }

  let floorCents = 0
  // Em centavos × pontos-base, tudo inteiro: somar as faixas em float poderia perder o meio centavo.
  let total = 0
  let roundedCents = 0

  return brackets.map(({ upToCents, rate }) => {
    const sliceCents = Math.max(0, Math.min(grossCents, upToCents) - floorCents)
    total += sliceCents * roundHalfUp(rate * BASIS_POINTS)
    floorCents = upToCents

    const previousCents = roundedCents
    roundedCents = roundHalfUp(total / BASIS_POINTS)

    return { upToCents, rate, sliceCents, contributionCents: roundedCents - previousCents }
  })
}
