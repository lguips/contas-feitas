import { addDays, dayOfWeek, diffInDays, type PlainDate } from './dates'
import { nationalHolidays } from './holidays'

/** Data-limite de um pagamento. */
export interface DueDate {
  /** O dia que a lei dá. */
  readonly legal: PlainDate
  /** O dia útil em que dá para pagar sem passar dele. */
  readonly date: PlainDate
}

function isBusinessDay(date: PlainDate): boolean {
  const weekday = dayOfWeek(date)

  if (weekday === 0 || weekday === 6) return false

  return !nationalHolidays(date.year).some((holiday) => diffInDays(holiday.date, date) === 0)
}

/**
 * Prazo que cai em fim de semana ou feriado nacional é antecipado para o dia útil anterior. A lei
 * só diz "até" tal dia; antecipar é a orientação do app. Ponto facultativo conta como dia útil.
 */
export function dueDate(legal: PlainDate): DueDate {
  let date = legal

  while (!isBusinessDay(date)) date = addDays(date, -1)

  return { legal, date }
}
