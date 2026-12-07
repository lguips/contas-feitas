import type { Schedule } from './types'

export type AmortizationSystem = 'price' | 'sac'

export interface InterestComparison {
  /** O sistema que paga menos juros, ou `null` se os dois pagam o mesmo. */
  cheaperSystem: AmortizationSystem | null
  /** Quanto se paga a menos de juros nele. Nunca é negativo. */
  differenceCents: number
}

export interface ExtraSavings {
  interestCents: number
  months: number
}

/**
 * Compara os juros totais das duas tabelas do mesmo empréstimo. Sem extra, o SAC nunca perde; com
 * um extra alto, a Price pode sair mais barata, porque mantém a parcela e o juro economizado vira
 * amortização.
 */
export function compareInterest({
  price,
  sac,
}: {
  price: Schedule
  sac: Schedule
}): InterestComparison {
  const priceMinusSacCents = price.totalInterestCents - sac.totalInterestCents
  const differenceCents = Math.abs(priceMinusSacCents)

  if (priceMinusSacCents === 0) return { cheaperSystem: null, differenceCents }

  return { cheaperSystem: priceMinusSacCents > 0 ? 'sac' : 'price', differenceCents }
}

/**
 * O que a amortização extra economiza, comparando duas tabelas do mesmo sistema. Os meses saem do
 * cronograma sem extra, e não do prazo contratado: a Price pode terminar antes do prazo só pelo
 * arredondamento da parcela.
 */
export function calculateExtraSavings({
  withoutExtra,
  withExtra,
}: {
  withoutExtra: Schedule
  withExtra: Schedule
}): ExtraSavings {
  return {
    interestCents: withoutExtra.totalInterestCents - withExtra.totalInterestCents,
    months: withoutExtra.months - withExtra.months,
  }
}
