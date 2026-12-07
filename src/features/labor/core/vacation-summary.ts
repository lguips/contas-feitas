/** O que a página de férias mostra: valores, datas e as frases que explicam cada um. */
import { compareDates, dayOfWeek, type PlainDate } from '@/shared/core/dates'
import type { DueDate } from './business-days'
import { formatDayMonth, formatWeekdayDate, WEEKDAY_NAMES } from './date-labels'
import { holidayOn } from './holidays'
import { taxTablesFor } from './tax-tables'
import { vacationPay, type VacationPay } from './vacation-pay'
import {
  startRestriction,
  vacationDates,
  type VacationDates,
  type WorkWeek,
} from './vacation-rules'
import type { VacationState } from './validation'

export interface VacationSummary {
  readonly pay: VacationPay
  readonly dates: VacationDates
  /**
   * Ano das tabelas usadas no lugar das de um ano que ainda não tem as suas, ou `null` quando cada
   * pagamento usou a do próprio ano.
   */
  readonly fallbackTableYear: number | null
}

export function vacationSummary(state: VacationState): VacationSummary {
  const pay = vacationPay(state)
  const dates = vacationDates(state, state.workWeek)
  const paymentYears = [dates.paymentDue.date.year, ...pay.paychecks.map((check) => check.year)]
  const fallback = paymentYears.map(taxTablesFor).find((selection) => selection.isFromEarlierYear)

  return { pay, dates, fallbackTableYear: fallback?.tables.year ?? null }
}

/** A resposta para o dia tocado no calendário. */
export function startMessage(picked: PlainDate, start: PlainDate, workWeek: WorkWeek): string {
  const restriction = startRestriction(picked, workWeek)

  if (restriction) return restriction

  return compareDates(picked, start) === 0
    ? `Início escolhido: ${formatWeekdayDate(start)}.`
    : `Dá para começar na data de ${formatDayMonth(picked)}: toque nela para escolher.`
}

/** Por que a data de pagamento mostrada é essa (CLT, art. 145). */
export function paymentExplanation({ legal, date }: DueDate): string {
  const rule = 'A lei manda pagar até 2 dias antes do início'

  if (compareDates(legal, date) === 0) return `${rule}.`

  const weekday = dayOfWeek(legal)
  const causes = [
    holidayOn(legal) && 'feriado',
    (weekday === 0 || weekday === 6) && WEEKDAY_NAMES[weekday],
  ].filter(Boolean)

  return `${rule} (${formatDayMonth(legal)}). Como cai em ${causes.join(' e ')}, mostramos o dia útil anterior.`
}
