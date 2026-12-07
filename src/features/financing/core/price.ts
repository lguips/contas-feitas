import { roundHalfUp } from '@/shared/core/money'
import { buildSchedule } from './schedule'
import type { LoanInput, Schedule } from './types'

/** PMT = P · i / (1 − (1 + i)^−n). Sem juros, a fórmula dividiria por zero: vale P / n. */
function fixedPaymentCents({ principalCents, monthlyRate, months }: LoanInput): number {
  if (monthlyRate === 0) return roundHalfUp(principalCents / months)

  return roundHalfUp((principalCents * monthlyRate) / (1 - (1 + monthlyRate) ** -months))
}

/**
 * Tabela Price: parcela fixa. Juros de cada mês arredondados para o centavo (meio para cima);
 * a última parcela absorve a diferença para zerar o saldo. Quando o arredondamento da parcela
 * quita a dívida antes do prazo, o cronograma termina ali.
 */
export function buildPriceSchedule(input: LoanInput): Schedule {
  const fixedCents = fixedPaymentCents(input)

  return buildSchedule(input, (interestCents) => fixedCents - interestCents)
}
