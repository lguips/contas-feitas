/**
 * Quando e como as férias podem ser tiradas.
 * CLT, arts. 129 a 145: https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm
 */
import { dueDate, type DueDate } from './business-days'
import { addDays, dayOfWeek, diffInDays, type PlainDate, type Weekday } from '@/shared/core/dates'
import { holidayOn } from './holidays'

export interface WorkWeek {
  /** Repouso semanal remunerado; em regra, o domingo. */
  readonly paidRestDays: readonly Weekday[]
  /** Dias sem trabalho que não são repouso remunerado, como o sábado compensado. */
  readonly otherDaysOff: readonly Weekday[]
}

export const DEFAULT_WORK_WEEK: WorkWeek = { paidRestDays: [0], otherDaysOff: [6] }

export interface VacationPeriod {
  readonly start: PlainDate
  /** Dias corridos: feriado e fim de semana no meio contam. */
  readonly days: number
}

export interface VacationDates {
  readonly lastDay: PlainDate
  /** O primeiro dia de trabalho depois das férias. */
  readonly returnDate: PlainDate
  readonly paymentDue: DueDate
}

// Art. 130: faltas sem justificativa no período aquisitivo.
const ENTITLEMENT_BY_ABSENCES = [
  { upTo: 5, days: 30 },
  { upTo: 14, days: 24 },
  { upTo: 23, days: 18 },
  { upTo: 32, days: 12 },
] as const

// Art. 134, § 1º.
const MAX_PERIODS = 3
const MIN_MAIN_PERIOD_DAYS = 14
const MIN_PERIOD_DAYS = 5

// Art. 134, § 3º.
const BLOCKED_DAYS_BEFORE = 2

// Art. 145.
const PAYMENT_DAYS_BEFORE = 2

const WEEKDAYS = [
  { article: 'o', name: 'domingo' },
  { article: 'a', name: 'segunda' },
  { article: 'a', name: 'terça' },
  { article: 'a', name: 'quarta' },
  { article: 'a', name: 'quinta' },
  { article: 'a', name: 'sexta' },
  { article: 'o', name: 'sábado' },
] as const

export function assertPeriodDays(days: number): void {
  if (!Number.isInteger(days) || days < 1) {
    throw new RangeError(`days must be a positive integer, got ${days}`)
  }
}

/** Dias de férias a que as faltas sem justificativa do período aquisitivo dão direito. */
export function entitledDays(unjustifiedAbsences: number): number {
  if (!Number.isInteger(unjustifiedAbsences) || unjustifiedAbsences < 0) {
    throw new RangeError(
      `unjustifiedAbsences must be a non-negative integer, got ${unjustifiedAbsences}`,
    )
  }

  return ENTITLEMENT_BY_ABSENCES.find(({ upTo }) => unjustifiedAbsences <= upTo)?.days ?? 0
}

/** Dias que podem ser vendidos como abono pecuniário: um terço do direito (art. 143). */
export function sellableDays(entitled: number): number {
  return entitled / 3
}

/**
 * Por que as férias não podem começar nesse dia, ou `null` se podem. Não começam em feriado nem em
 * dia sem trabalho (TST, Precedente Normativo 100), nem nos 2 dias antes de um feriado ou do
 * repouso semanal remunerado (CLT, art. 134, § 3º). Os outros dias de folga não abrem essa janela,
 * e ponto facultativo não é feriado. `localHolidays` são os estaduais e municipais, que vedam o
 * início como os nacionais.
 */
export function startRestriction(
  date: PlainDate,
  workWeek: WorkWeek,
  localHolidays: readonly PlainDate[] = [],
): string | null {
  const weekday = dayOfWeek(date)
  const { article, name } = WEEKDAYS[weekday]
  const refusal = `Não pode começar n${article} ${name}`
  const holiday = holidayOn(date)
  const isLocalHoliday = (day: PlainDate) =>
    localHolidays.some((local) => diffInDays(local, day) === 0)

  if (holiday) return `Não pode começar em um feriado (${holiday.name}).`
  if (isLocalHoliday(date)) return 'Não pode começar em um feriado local.'
  if (workWeek.paidRestDays.includes(weekday)) return `${refusal}: é dia de repouso.`
  if (workWeek.otherDaysOff.includes(weekday)) return `${refusal}: é dia de folga.`

  for (let ahead = 1; ahead <= BLOCKED_DAYS_BEFORE; ahead++) {
    const next = addDays(date, ahead)
    const when = ahead === 1 ? 'no dia seguinte' : `daqui a ${ahead} dias`
    const nextHoliday = holidayOn(next)

    if (nextHoliday) return `${refusal}: ${nextHoliday.name} (feriado) é ${when}.`
    if (isLocalHoliday(next)) return `${refusal}: um feriado local é ${when}.`

    const nextWeekday = dayOfWeek(next)

    if (workWeek.paidRestDays.includes(nextWeekday)) {
      const rest = WEEKDAYS[nextWeekday]

      return `${refusal}: ${rest.article} ${rest.name} (repouso) é ${when}.`
    }
  }

  return null
}

/**
 * O que há de errado na divisão das férias, ou `null`. São até 3 períodos; quando há divisão, um
 * deles tem 14 dias ou mais e os outros, 5 ou mais (art. 134, § 1º). `daysToTake` é o direito menos
 * os dias vendidos.
 */
export function splitProblem(periodDays: readonly number[], daysToTake: number): string | null {
  periodDays.forEach(assertPeriodDays)

  if (periodDays.length > MAX_PERIODS) {
    return `As férias podem ser divididas em até ${MAX_PERIODS} períodos.`
  }

  if (periodDays.length > 1) {
    if (periodDays.some((days) => days < MIN_PERIOD_DAYS)) {
      return `Cada período precisa ter pelo menos ${MIN_PERIOD_DAYS} dias.`
    }

    if (periodDays.every((days) => days < MIN_MAIN_PERIOD_DAYS)) {
      return `Um dos períodos precisa ter pelo menos ${MIN_MAIN_PERIOD_DAYS} dias.`
    }
  }

  const total = periodDays.reduce((sum, days) => sum + days, 0)

  if (total !== daysToTake) {
    return `Os períodos somam ${total} dias, e precisam somar ${daysToTake}.`
  }

  return null
}

function overlap(a: VacationPeriod, b: VacationPeriod): boolean {
  const gap = diffInDays(a.start, b.start)

  return gap >= 0 ? gap < a.days : -gap < b.days
}

/** A divisão e, com ela certa, se algum dia aparece em dois períodos. */
export function scheduleProblem(
  periods: readonly VacationPeriod[],
  daysToTake: number,
): string | null {
  const problem = splitProblem(
    periods.map((period) => period.days),
    daysToTake,
  )

  if (problem) return problem

  const overlapping = periods.some((period, index) =>
    periods.slice(index + 1).some((other) => overlap(period, other)),
  )

  return overlapping ? 'Os períodos não podem se sobrepor.' : null
}

// Pula repouso, folga e feriado. Ponto facultativo conta como dia de trabalho.
function firstWorkingDay(from: PlainDate, workWeek: WorkWeek): PlainDate {
  const daysOff = new Set([...workWeek.paidRestDays, ...workWeek.otherDaysOff])

  if (daysOff.size === WEEKDAYS.length) {
    throw new RangeError('workWeek must have at least one working day')
  }

  let date = from

  while (daysOff.has(dayOfWeek(date)) || holidayOn(date)) date = addDays(date, 1)

  return date
}

/**
 * Último dia, volta ao trabalho e data-limite do pagamento, que é de até 2 dias antes do início
 * (art. 145) e, caindo em dia sem expediente, é antecipada.
 */
export function vacationDates({ start, days }: VacationPeriod, workWeek: WorkWeek): VacationDates {
  assertPeriodDays(days)

  return {
    lastDay: addDays(start, days - 1),
    returnDate: firstWorkingDay(addDays(start, days), workWeek),
    paymentDue: dueDate(addDays(start, -PAYMENT_DAYS_BEFORE)),
  }
}
