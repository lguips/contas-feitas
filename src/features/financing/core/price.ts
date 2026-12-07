import { roundHalfUp } from '@/shared/core/money'
import { buildSchedule } from './schedule'
import type { LoanInput, Schedule } from './types'

// A Calculadora do Cidadão (Banco Central) recebe a taxa mensal com 6 casas em porcentagem, que
// são 8 em decimal, e arredonda 1 / (1 + i) na 7ª casa antes de elevar ao prazo.
const RATE_SCALE = 1e8
const DISCOUNT_SCALE = 1e7

// Abaixo de 0,1% ao mês esse arredondamento distorce a parcela (perto de zero, a própria
// calculadora devolve valores sem sentido), então vale a fórmula sem arredondar.
const MIN_CENTRAL_BANK_RATE = 0.001

/** 1 / (1 + i), o quanto vale hoje um real pago daqui a um mês, e a taxa que a parcela usa. */
function paymentFactors(monthlyRate: number): { rate: number; discount: number } {
  if (monthlyRate < MIN_CENTRAL_BANK_RATE) {
    return { rate: monthlyRate, discount: 1 / (1 + monthlyRate) }
  }

  const rate = roundHalfUp(monthlyRate * RATE_SCALE) / RATE_SCALE

  return { rate, discount: roundHalfUp(DISCOUNT_SCALE / (1 + rate)) / DISCOUNT_SCALE }
}

/**
 * PMT = P · i / (1 − vⁿ), com v = 1 / (1 + i), igual à da Calculadora do Cidadão. Sem juros, a
 * fórmula dividiria por zero: vale P / n.
 */
function fixedPaymentCents({ principalCents, monthlyRate, months }: LoanInput): number {
  if (monthlyRate === 0) return roundHalfUp(principalCents / months)

  const { rate, discount } = paymentFactors(monthlyRate)

  return roundHalfUp((principalCents * rate) / (1 - discount ** months))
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
