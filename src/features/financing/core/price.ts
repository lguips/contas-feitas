import { roundHalfUp } from '@/shared/core/money'
import { assertValidRate } from './rates'
import type { Installment, LoanInput, Schedule } from './types'

function assertValidLoan({ principalCents, monthlyRate, months }: LoanInput): void {
  if (!Number.isSafeInteger(principalCents) || principalCents <= 0) {
    throw new RangeError(
      `Principal must be a positive integer in cents. Received ${principalCents}.`,
    )
  }

  if (!Number.isInteger(months) || months <= 0) {
    throw new RangeError(`Term must be a positive whole number of months. Received ${months}.`)
  }

  assertValidRate(monthlyRate)
}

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
  assertValidLoan(input)

  const { principalCents, monthlyRate, months } = input
  const fixedCents = fixedPaymentCents(input)
  const installments: Installment[] = []
  let balanceCents = principalCents
  let totalInterestCents = 0
  let totalPaidCents = 0

  for (let month = 1; month <= months && balanceCents > 0; month++) {
    const interestCents = roundHalfUp(balanceCents * monthlyRate)
    const amortizationCents =
      month === months ? balanceCents : Math.min(fixedCents - interestCents, balanceCents)
    const paymentCents = interestCents + amortizationCents

    balanceCents -= amortizationCents
    totalInterestCents += interestCents
    totalPaidCents += paymentCents
    installments.push({
      month,
      paymentCents,
      interestCents,
      amortizationCents,
      extraCents: 0,
      balanceCents,
    })
  }

  return { installments, totalInterestCents, totalPaidCents, months: installments.length }
}
