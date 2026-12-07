import { roundHalfUp } from '@/shared/core/money'
import { assertValidRate } from './rates'
import type { Installment, LoanInput, Schedule } from './types'

function assertValidLoan({
  principalCents,
  monthlyRate,
  months,
  extraMonthlyCents = 0,
}: LoanInput): void {
  if (!Number.isSafeInteger(principalCents) || principalCents <= 0) {
    throw new RangeError(
      `Principal must be a positive integer in cents. Received ${principalCents}.`,
    )
  }

  if (!Number.isInteger(months) || months <= 0) {
    throw new RangeError(`Term must be a positive whole number of months. Received ${months}.`)
  }

  if (!Number.isSafeInteger(extraMonthlyCents) || extraMonthlyCents < 0) {
    throw new RangeError(
      `Extra amortization must be a non-negative integer in cents. Received ${extraMonthlyCents}.`,
    )
  }

  assertValidRate(monthlyRate)
}

/**
 * O mês a mês comum a Price e SAC: juros sobre o saldo, arredondados para o centavo (meio para
 * cima), mais a amortização que o sistema define, sem nunca passar do saldo. No último mês do
 * prazo, a amortização é o saldo inteiro.
 *
 * A amortização extra segue o modo "reduzir prazo": abate do saldo depois da parcela, limitada ao
 * que resta, sem recalcular a parcela (Price) nem a amortização (SAC). A dívida acaba antes.
 */
export function buildSchedule(
  input: LoanInput,
  amortizationFor: (interestCents: number) => number,
): Schedule {
  assertValidLoan(input)

  const { principalCents, monthlyRate, months, extraMonthlyCents = 0 } = input
  const installments: Installment[] = []
  let balanceCents = principalCents
  let totalInterestCents = 0
  let totalPaidCents = 0

  for (let month = 1; month <= months && balanceCents > 0; month++) {
    const interestCents = roundHalfUp(balanceCents * monthlyRate)
    const amortizationCents =
      month === months ? balanceCents : Math.min(amortizationFor(interestCents), balanceCents)
    const paymentCents = interestCents + amortizationCents

    balanceCents -= amortizationCents
    const extraCents = Math.min(extraMonthlyCents, balanceCents)
    balanceCents -= extraCents

    totalInterestCents += interestCents
    totalPaidCents += paymentCents + extraCents
    installments.push({
      month,
      paymentCents,
      interestCents,
      amortizationCents,
      extraCents,
      balanceCents,
    })
  }

  return { installments, totalInterestCents, totalPaidCents, months: installments.length }
}
