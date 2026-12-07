import { roundHalfUp } from '@/shared/core/money'
import type { InssBracket } from './tax-tables/types'

const BASIS_POINTS = 10_000

/**
 * Contribuição do empregado ao INSS: cada alíquota incide só sobre a parte do salário dentro da
 * sua faixa, e o que passa do teto não contribui. As faixas são somadas sem arredondar, e o total
 * é arredondado uma vez, no fim.
 *
 * Vale para um salário de contribuição por vez: o 13º é calculado em separado do salário do mês
 * (Decreto 3.048/1999, art. 214, §§ 6º e 7º).
 */
export function inssContribution(grossCents: number, brackets: readonly InssBracket[]): number {
  if (!Number.isInteger(grossCents) || grossCents < 0) {
    throw new RangeError(`grossCents must be a non-negative integer, got ${grossCents}`)
  }

  let floorCents = 0
  // Em centavos × pontos-base, tudo inteiro: somar as faixas em float poderia perder o meio centavo.
  let total = 0

  for (const { upToCents, rate } of brackets) {
    const sliceCents = Math.max(0, Math.min(grossCents, upToCents) - floorCents)
    total += sliceCents * roundHalfUp(rate * BASIS_POINTS)
    floorCents = upToCents
  }

  return roundHalfUp(total / BASIS_POINTS)
}
