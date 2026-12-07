/** O que o calendário das férias marca em cada dia, e o motivo de cada marca. */
import type { DayKind, LegendItem, MarkFor } from '@/shared/core/calendar'
import { compareDates, dayOfWeek, diffInDays } from '@/shared/core/dates'
import { holidayOn } from './holidays'
import {
  startRestriction,
  type VacationDates,
  type VacationPeriod,
  type WorkWeek,
} from './vacation-rules'

export const VACATION_LEGEND: readonly LegendItem[] = [
  { kind: 'vacation', label: 'Férias' },
  { kind: 'holiday', label: 'Feriado' },
  { kind: 'off', label: 'Folga' },
  { kind: 'blocked', label: 'Não pode começar' },
]

/**
 * `period` e `dates` são as férias que estão na tela; `workWeek` é a do formulário, que decide em
 * que dias dá para começar.
 */
export function vacationMarks(
  period: VacationPeriod,
  dates: VacationDates,
  workWeek: WorkWeek,
): MarkFor {
  const daysOff = new Set([...workWeek.paidRestDays, ...workWeek.otherDaysOff])

  return (date) => {
    const holiday = holidayOn(date)
    const isOff = daysOff.has(dayOfWeek(date))
    const offset = diffInDays(period.start, date)
    const kinds: DayKind[] = []
    const notes: string[] = []
    let tag: string | undefined

    if (holiday) kinds.push('holiday')
    if (isOff) kinds.push('off')

    // Dentro das férias não importa se o dia serviria de início.
    if (offset >= 0 && offset < period.days) {
      kinds.push('vacation')
      notes.push(offset === 0 ? 'Início das férias.' : 'Dia dentro das férias.')
      if (holiday) notes.push(`Feriado: ${holiday.name}.`)
    } else {
      if (compareDates(date, dates.paymentDue.date) === 0) {
        kinds.push('payment')
        notes.push('Data-limite do pagamento das férias.')
        tag = 'paga'
      }

      if (compareDates(date, dates.returnDate) === 0) {
        kinds.push('return')
        notes.push('Volta ao trabalho.')
        tag = 'volta'
      }

      const restriction = startRestriction(date, workWeek)

      if (restriction) {
        notes.push(restriction)
        // Feriado e folga já se explicam; o risco é para o dia de trabalho que não serve.
        if (!holiday && !isOff) kinds.push('blocked')
      }
    }

    return kinds.length > 0 ? { kinds, note: notes.join(' '), ...(tag && { tag }) } : undefined
  }
}
