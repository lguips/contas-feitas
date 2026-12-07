/**
 * Melhores datas: entre os dias em que as férias podem começar, os que mais emendam com folgas e
 * feriados. É uma sugestão, porque quem marca as férias é o empregador (CLT, art. 136).
 */
import {
  addDays,
  compareDates,
  dayOfWeek,
  diffInDays,
  formatPlainDate,
  type PlainDate,
} from '@/shared/core/dates'
import { holidayOn, optionalDays } from './holidays'
import {
  assertPeriodDays,
  splitProblem,
  startRestriction,
  type VacationPeriod,
  type WorkWeek,
} from './vacation-rules'

export interface PlannerOptions {
  /** Ano em que cada período começa; ele pode terminar no ano seguinte. */
  readonly year: number
  readonly workWeek: WorkWeek
  /** Feriados estaduais e municipais informados por quem usa. */
  readonly localHolidays: readonly PlainDate[]
  /** Se o Carnaval, a Quarta-feira de Cinzas e o Corpus Christi são folga na empresa. */
  readonly countOptionalDays: boolean
  /** Nenhum período começa antes: sem isso, o ano corrente sugeriria datas que já passaram. */
  readonly earliestStart?: PlainDate
}

export interface PlannedPeriod extends VacationPeriod {
  readonly lastDay: PlainDate
  /** Primeiro e último dia sem trabalho, com o que emenda antes e depois das férias. */
  readonly restStart: PlainDate
  readonly restEnd: PlainDate
  readonly restDays: number
  /** Dias de descanso além dos de férias. */
  readonly gainedDays: number
}

export interface Suggestion {
  /** Em ordem de data, que pode não ser a ordem em que a divisão foi informada. */
  readonly periods: readonly PlannedPeriod[]
  readonly restDays: number
  readonly gainedDays: number
}

const MAX_SUGGESTIONS = 10

// Busca simples: só as melhores datas de cada período são combinadas entre si.
const CANDIDATES_PER_PERIOD = 40

function isDayOff(date: PlainDate, options: PlannerOptions): boolean {
  const { workWeek, localHolidays, countOptionalDays } = options
  const weekday = dayOfWeek(date)
  const isDate = (other: PlainDate) => diffInDays(other, date) === 0

  return (
    workWeek.paidRestDays.includes(weekday) ||
    workWeek.otherDaysOff.includes(weekday) ||
    holidayOn(date) !== undefined ||
    localHolidays.some(isDate) ||
    (countOptionalDays && optionalDays(date.year).some((day) => isDate(day.date)))
  )
}

// A lei não veda começar num ponto facultativo, mas quem já folga nele gastaria um dia à toa.
function possibleStarts(options: PlannerOptions): PlainDate[] {
  const { earliestStart } = options
  const newYear = { year: options.year, month: 1, day: 1 }
  const length = diffInDays(newYear, { year: options.year + 1, month: 1, day: 1 })

  return Array.from({ length }, (_, index) => addDays(newYear, index)).filter(
    (date) =>
      (!earliestStart || compareDates(date, earliestStart) >= 0) &&
      !isDayOff(date, options) &&
      startRestriction(date, options.workWeek, options.localHolidays) === null,
  )
}

function adjacentDaysOff(date: PlainDate, step: 1 | -1, options: PlannerOptions): number {
  let count = 0

  while (isDayOff(addDays(date, step * (count + 1)), options)) count++

  return count
}

function planPeriod(start: PlainDate, days: number, options: PlannerOptions): PlannedPeriod {
  const lastDay = addDays(start, days - 1)
  const before = adjacentDaysOff(start, -1, options)
  const after = adjacentDaysOff(lastDay, 1, options)

  return {
    start,
    days,
    lastDay,
    restStart: addDays(start, -before),
    restEnd: addDays(lastDay, after),
    restDays: before + days + after,
    gainedDays: before + after,
  }
}

/**
 * Todos os inícios permitidos no ano para um período, do que ganha mais dias de descanso para o que
 * ganha menos; no empate, o mais cedo.
 */
export function rankStarts(days: number, options: PlannerOptions): PlannedPeriod[] {
  assertPeriodDays(days)

  // A ordenação é estável, então o empate mantém a ordem do calendário.
  return possibleStarts(options)
    .map((start) => planPeriod(start, days, options))
    .sort((a, b) => b.gainedDays - a.gainedDays)
}

// Sem um dia de trabalho no meio, os dois viram um descanso só e a folga entre eles conta em dobro.
function areApart(a: PlannedPeriod, b: PlannedPeriod): boolean {
  const [first, second] = compareDates(a.start, b.start) < 0 ? [a, b] : [b, a]

  return diffInDays(first.restEnd, second.start) > 1
}

function combine(
  candidates: readonly PlannedPeriod[][],
  chosen: readonly PlannedPeriod[] = [],
): (readonly PlannedPeriod[])[] {
  const [options, ...others] = candidates

  if (!options) return [chosen]

  return options
    .filter((option) => chosen.every((period) => areApart(option, period)))
    .flatMap((option) => combine(others, [...chosen, option]))
}

function toSuggestion(periods: readonly PlannedPeriod[]): Suggestion {
  return {
    periods: [...periods].sort((a, b) => compareDates(a.start, b.start)),
    restDays: periods.reduce((sum, period) => sum + period.restDays, 0),
    gainedDays: periods.reduce((sum, period) => sum + period.gainedDays, 0),
  }
}

function compareSuggestions(a: Suggestion, b: Suggestion): number {
  if (a.gainedDays !== b.gainedDays) return b.gainedDays - a.gainedDays

  for (const [index, period] of a.periods.entries()) {
    const order = compareDates(period.start, b.periods[index]!.start)

    if (order !== 0) return order
  }

  return 0
}

// Sem repetir data de início, para a lista não virar dez variações da mesma sugestão.
function pickDistinct(sorted: readonly Suggestion[]): Suggestion[] {
  const used = new Set<string>()
  const picked: Suggestion[] = []

  for (const suggestion of sorted) {
    if (picked.length === MAX_SUGGESTIONS) break

    const starts = suggestion.periods.map((period) => formatPlainDate(period.start))

    if (starts.some((start) => used.has(start))) continue

    starts.forEach((start) => used.add(start))
    picked.push(suggestion)
  }

  return picked
}

/**
 * As melhores formas de marcar uma divisão das férias (CLT, art. 134, § 1º), com até 10 sugestões.
 * Os períodos não se sobrepõem nem se emendam.
 */
export function suggestVacations(
  periodDays: readonly number[],
  options: PlannerOptions,
): Suggestion[] {
  if (periodDays.length === 0) throw new RangeError('periodDays must not be empty')

  const total = periodDays.reduce((sum, days) => sum + days, 0)
  const problem = splitProblem(periodDays, total)

  if (problem) throw new RangeError(problem)

  const candidates = periodDays.map((days) =>
    rankStarts(days, options).slice(0, CANDIDATES_PER_PERIOD),
  )

  return pickDistinct(combine(candidates).map(toSuggestion).sort(compareSuggestions))
}
