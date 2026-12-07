import { compareInterest, type InterestComparison } from './compare'
import type { Schedule } from './types'

export interface ScheduleSummary {
  /** Juros + amortização do 1º mês, sem o extra. */
  firstPaymentCents: number
  lastPaymentCents: number
  totalInterestCents: number
  /** Inclui os extras. */
  totalPaidCents: number
  months: number
}

export interface ComparisonOverview extends InterestComparison {
  price: ScheduleSummary
  sac: ScheduleSummary
  /**
   * O preço de pagar menos juros: quanto a 1ª parcela do sistema mais barato é maior que a do
   * outro. É 0 quando ela não é maior, ou quando os juros empatam.
   */
  higherFirstPaymentCents: number
}

export function summarizeSchedule({
  installments,
  totalInterestCents,
  totalPaidCents,
  months,
}: Schedule): ScheduleSummary {
  return {
    // Uma tabela de entrada válida tem pelo menos um mês; o `?? 0` é só para o tipo.
    firstPaymentCents: installments[0]?.paymentCents ?? 0,
    lastPaymentCents: installments[installments.length - 1]?.paymentCents ?? 0,
    totalInterestCents,
    totalPaidCents,
    months,
  }
}

/** Tudo que o resumo Price × SAC mostra na tela. */
export function summarizeComparison(schedules: {
  price: Schedule
  sac: Schedule
}): ComparisonOverview {
  const comparison = compareInterest(schedules)
  const price = summarizeSchedule(schedules.price)
  const sac = summarizeSchedule(schedules.sac)

  const priceMinusSacCents = price.firstPaymentCents - sac.firstPaymentCents
  const cheaperMinusOtherCents = {
    price: priceMinusSacCents,
    sac: -priceMinusSacCents,
  }
  const higherFirstPaymentCents = comparison.cheaperSystem
    ? Math.max(0, cheaperMinusOtherCents[comparison.cheaperSystem])
    : 0

  return { ...comparison, price, sac, higherFirstPaymentCents }
}
