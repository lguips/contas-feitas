import { buildSchedule } from './schedule'
import type { LoanInput, Schedule } from './types'

/**
 * Tabela SAC: amortização constante, então a parcela cai junto com os juros. A amortização é
 * P / n arredondado para baixo, e o resto da divisão fica para a última parcela.
 */
export function buildSacSchedule(input: LoanInput): Schedule {
  // `floor`, e não `roundHalfUp`: arredondar para cima poderia quitar a dívida antes do prazo.
  const constantCents = Math.floor(input.principalCents / input.months)

  return buildSchedule(input, () => constantCents)
}
