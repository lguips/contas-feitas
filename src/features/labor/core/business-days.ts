import { addDays, dayOfWeek, type PlainDate } from '@/shared/core/dates'
import { WEEKDAY_NAMES } from './date-labels'
import { holidayOn } from './holidays'

/** Data-limite de um pagamento. */
export interface DueDate {
  /** O dia que a lei dá. */
  readonly legal: PlainDate
  /** O dia útil em que dá para pagar sem passar dele. */
  readonly date: PlainDate
}

/** Por que o dia não é útil ("feriado", "sábado", "domingo"); vazio em dia útil. */
export function closedDayCauses(date: PlainDate): string[] {
  const weekday = dayOfWeek(date)
  const causes: string[] = []

  if (holidayOn(date)) causes.push('feriado')
  if (weekday === 0 || weekday === 6) causes.push(WEEKDAY_NAMES[weekday])

  return causes
}

/**
 * Prazo que cai em fim de semana ou feriado nacional é antecipado para o dia útil anterior. A lei
 * só diz "até" tal dia; antecipar é a orientação do app. Ponto facultativo conta como dia útil.
 */
export function dueDate(legal: PlainDate): DueDate {
  let date = legal

  while (closedDayCauses(date).length > 0) date = addDays(date, -1)

  return { legal, date }
}
