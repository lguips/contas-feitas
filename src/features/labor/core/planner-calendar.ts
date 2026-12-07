/** O que o ano inteiro das melhores datas marca em cada dia. */
import type { DayKind, LegendItem, MarkFor } from '@/shared/core/calendar'
import { compareDates, dayOfWeek, type PlainDate } from '@/shared/core/dates'
import { holidayOn, optionalDays } from './holidays'
import type { PlannedPeriod, PlannerOptions } from './vacation-planner'

export const PLANNER_LEGEND: readonly LegendItem[] = [
  { kind: 'vacation', label: 'Férias' },
  { kind: 'rest', label: 'Descanso emendado' },
  { kind: 'holiday', label: 'Feriado' },
  { kind: 'optional', label: 'Ponto facultativo' },
]

const isBetween = (date: PlainDate, first: PlainDate, last: PlainDate) =>
  compareDates(date, first) >= 0 && compareDates(date, last) <= 0

/**
 * `periods` são os da sugestão escolhida, e podem ser nenhum. Os pontos facultativos aparecem mesmo
 * quando não contam como folga, para a pessoa saber onde caem.
 */
export function plannerMarks(
  periods: readonly PlannedPeriod[],
  { workWeek, localHolidays }: Pick<PlannerOptions, 'workWeek' | 'localHolidays'>,
): MarkFor {
  const daysOff = new Set([...workWeek.paidRestDays, ...workWeek.otherDaysOff])

  return (date) => {
    const holiday = holidayOn(date)
    const isLocalHoliday = localHolidays.some((local) => compareDates(local, date) === 0)
    const optional = optionalDays(date.year).find((day) => compareDates(day.date, date) === 0)
    const inVacation = periods.some((period) => isBetween(date, period.start, period.lastDay))
    const inRest =
      !inVacation && periods.some((period) => isBetween(date, period.restStart, period.restEnd))
    const kinds: DayKind[] = []
    const notes: string[] = []

    if (inVacation) {
      kinds.push('vacation')
      notes.push('Férias.')
    }
    if (inRest) {
      kinds.push('rest')
      notes.push('Descanso emendado.')
    }
    if (holiday || isLocalHoliday) {
      kinds.push('holiday')
      notes.push(holiday ? `Feriado: ${holiday.name}.` : 'Feriado local.')
    }
    if (optional) {
      kinds.push('optional')
      notes.push(`Ponto facultativo: ${optional.name}.`)
    }
    if (daysOff.has(dayOfWeek(date))) {
      kinds.push('off')
      if (notes.length === 0) notes.push('Folga.')
    }

    return kinds.length > 0 ? { kinds, note: notes.join(' ') } : undefined
  }
}
