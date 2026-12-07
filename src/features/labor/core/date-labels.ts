/** Datas escritas como as telas mostram, sem o ano: o calendário ao lado já diz qual é. */
import { dayOfWeek, type PlainDate } from '@/shared/core/dates'

/** Do domingo ao sábado, na ordem do `Weekday`. */
export const WEEKDAY_NAMES = [
  'domingo',
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
] as const

/** "03/05" */
export function formatDayMonth({ day, month }: PlainDate): string {
  const pad = (value: number) => String(value).padStart(2, '0')

  return `${pad(day)}/${pad(month)}`
}

/** "segunda, 03/05" */
export function formatWeekdayDate(date: PlainDate): string {
  return `${WEEKDAY_NAMES[dayOfWeek(date)]}, ${formatDayMonth(date)}`
}

/** "seg, 03/05" */
export function formatShortWeekdayDate(date: PlainDate): string {
  return `${WEEKDAY_NAMES[dayOfWeek(date)].slice(0, 3)}, ${formatDayMonth(date)}`
}
