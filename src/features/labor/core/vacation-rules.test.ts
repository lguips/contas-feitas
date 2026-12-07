import { describe, expect, it } from 'vitest'
import { formatPlainDate, parsePlainDate, type PlainDate, type Weekday } from '@/shared/core/dates'
import {
  DEFAULT_WORK_WEEK,
  entitledDays,
  scheduleProblem,
  sellableDays,
  splitProblem,
  startRestriction,
  vacationDates,
  type WorkWeek,
} from './vacation-rules'

function date(iso: string): PlainDate {
  const parsed = parsePlainDate(iso)

  if (!parsed) throw new Error(`invalid date in test: ${iso}`)

  return parsed
}

const SATURDAY_AS_REST: WorkWeek = { paidRestDays: [0, 6], otherDaysOff: [] }
const ONLY_SUNDAY_OFF: WorkWeek = { paidRestDays: [0], otherDaysOff: [] }

describe('entitledDays', () => {
  it.each([
    [0, 30],
    [5, 30],
    [6, 24],
    [14, 24],
    [15, 18],
    [23, 18],
    [24, 12],
    [32, 12],
    [33, 0],
    [200, 0],
  ])('gives %i unjustified absences a right to %i days', (absences, days) => {
    expect(entitledDays(absences)).toBe(days)
  })

  it.each([-1, 1.5, Number.NaN])('rejects %s absences', (absences) => {
    expect(() => entitledDays(absences)).toThrow(RangeError)
  })
})

describe('sellableDays', () => {
  it.each([
    [30, 10],
    [24, 8],
    [18, 6],
    [12, 4],
    [0, 0],
  ])('lets a right to %i days sell %i', (entitled, sold) => {
    expect(sellableDays(entitled)).toBe(sold)
  })
})

describe('startRestriction', () => {
  it.each(['2027-05-03', '2027-05-06', '2027-04-22'])('allows starting on %s', (day) => {
    expect(startRestriction(date(day), DEFAULT_WORK_WEEK)).toBeNull()
  })

  it.each([
    ['2027-05-07', 'Não pode começar na sexta: o domingo (repouso) é daqui a 2 dias.'],
    ['2027-05-08', 'Não pode começar no sábado: é dia de folga.'],
    ['2027-05-09', 'Não pode começar no domingo: é dia de repouso.'],
    ['2027-04-19', 'Não pode começar na segunda: Tiradentes (feriado) é daqui a 2 dias.'],
    ['2027-04-20', 'Não pode começar na terça: Tiradentes (feriado) é no dia seguinte.'],
    ['2027-04-21', 'Não pode começar em um feriado (Tiradentes).'],
  ])('refuses %s with the reason', (day, reason) => {
    expect(startRestriction(date(day), DEFAULT_WORK_WEEK)).toBe(reason)
  })

  it('refuses a Thursday when Saturday is also a paid rest day', () => {
    expect(startRestriction(date('2027-05-06'), SATURDAY_AS_REST)).toBe(
      'Não pode começar na quinta: o sábado (repouso) é daqui a 2 dias.',
    )
  })

  it('allows a Thursday when only Sunday is off', () => {
    expect(startRestriction(date('2027-05-06'), ONLY_SUNDAY_OFF)).toBeNull()
  })

  it.each(['2027-05-07', '2027-05-08'])('refuses %s when only Sunday is off', (day) => {
    expect(startRestriction(date(day), ONLY_SUNDAY_OFF)).not.toBeNull()
  })

  it('works with a weekly rest in the middle of the week', () => {
    const wednesdayRest: WorkWeek = { paidRestDays: [3], otherDaysOff: [] }

    expect(startRestriction(date('2027-05-03'), wednesdayRest)).toBe(
      'Não pode começar na segunda: a quarta (repouso) é daqui a 2 dias.',
    )
    expect(startRestriction(date('2027-05-06'), wednesdayRest)).toBeNull()
  })

  it('does not open a two-day window before another day off', () => {
    const fridayOff: WorkWeek = { paidRestDays: [0], otherDaysOff: [5] as Weekday[] }

    expect(startRestriction(date('2027-05-06'), fridayOff)).toBeNull()
  })

  it('sees a holiday that falls in the next year', () => {
    expect(startRestriction(date('2027-12-30'), DEFAULT_WORK_WEEK)).toBe(
      'Não pode começar na quinta: Confraternização Universal (feriado) é daqui a 2 dias.',
    )
  })

  it.each([
    ['2027-06-16', 'Não pode começar em um feriado local.'],
    ['2027-06-15', 'Não pode começar na terça: um feriado local é no dia seguinte.'],
    ['2027-06-14', 'Não pode começar na segunda: um feriado local é daqui a 2 dias.'],
  ])('treats a local holiday like a national one on %s', (day, reason) => {
    const localHolidays = [date('2027-06-16')]

    expect(startRestriction(date(day), DEFAULT_WORK_WEEK, localHolidays)).toBe(reason)
  })

  it('does not treat an optional day as a holiday', () => {
    // Segunda de Carnaval de 2027: ponto facultativo, não feriado.
    expect(startRestriction(date('2027-02-08'), DEFAULT_WORK_WEEK)).toBeNull()
  })
})

describe('splitProblem', () => {
  it.each([[[30]], [[20, 10]], [[15, 15]], [[14, 8, 8]], [[9, 7, 14]]])('accepts %j', (periods) => {
    expect(splitProblem(periods, 30)).toBeNull()
  })

  it.each([
    [[9], 'Os períodos somam 9 dias, e precisam somar 30.'],
    [[10, 10, 10], 'Um dos períodos precisa ter pelo menos 14 dias.'],
    [[14, 12, 4], 'Cada período precisa ter pelo menos 5 dias.'],
    [[14, 6, 5, 5], 'As férias podem ser divididas em até 3 períodos.'],
    [[20, 20], 'Os períodos somam 40 dias, e precisam somar 30.'],
  ])('refuses %j', (periods, reason) => {
    expect(splitProblem(periods, 30)).toBe(reason)
  })

  it('does not ask a single period for 14 days', () => {
    expect(splitProblem([12], 12)).toBeNull()
  })

  it('checks the sum against the days left after selling', () => {
    expect(splitProblem([14, 6], 30 - sellableDays(30))).toBeNull()
    expect(splitProblem([30], 30 - sellableDays(30))).not.toBeNull()
  })

  it.each([0, -5, 7.5])('rejects a period of %s days', (days) => {
    expect(() => splitProblem([days], 30)).toThrow(RangeError)
  })
})

describe('scheduleProblem', () => {
  it('accepts periods that do not share a day, in any order', () => {
    const periods = [
      { start: date('2027-09-01'), days: 16 },
      { start: date('2027-05-03'), days: 14 },
    ]

    expect(scheduleProblem(periods, 30)).toBeNull()
  })

  it('accepts a period starting the day after another ends', () => {
    const periods = [
      { start: date('2027-05-03'), days: 14 },
      { start: date('2027-05-17'), days: 16 },
    ]

    expect(scheduleProblem(periods, 30)).toBeNull()
  })

  it('refuses periods that share a day, whatever the order', () => {
    const periods = [
      { start: date('2027-05-16'), days: 16 },
      { start: date('2027-05-03'), days: 14 },
    ]

    expect(scheduleProblem(periods, 30)).toBe('Os períodos não podem se sobrepor.')
  })

  it('reports a wrong split before looking at the dates', () => {
    const periods = [
      { start: date('2027-05-03'), days: 10 },
      { start: date('2027-05-03'), days: 10 },
    ]

    expect(scheduleProblem(periods, 30)).toBe('Um dos períodos precisa ter pelo menos 14 dias.')
  })
})

describe('vacationDates', () => {
  it.each([
    ['2027-05-03', 9, '2027-05-11', '2027-05-12'],
    ['2027-06-01', 30, '2027-06-30', '2027-07-01'],
    ['2027-12-20', 14, '2028-01-02', '2028-01-03'],
  ])('starting on %s for %i days ends on %s', (start, days, lastDay, returnDate) => {
    const dates = vacationDates({ start: date(start), days }, DEFAULT_WORK_WEEK)

    expect(formatPlainDate(dates.lastDay)).toBe(lastDay)
    expect(formatPlainDate(dates.returnDate)).toBe(returnDate)
  })

  it.each([
    ['skips the weekend', '2027-05-31', 20, DEFAULT_WORK_WEEK, '2027-06-21'],
    ['skips a holiday', '2027-04-07', 14, DEFAULT_WORK_WEEK, '2027-04-22'],
    ['goes back on a Saturday that is worked', '2027-05-03', 5, ONLY_SUNDAY_OFF, '2027-05-08'],
    ['counts an optional day as a working day', '2027-01-25', 14, DEFAULT_WORK_WEEK, '2027-02-08'],
  ])('%s when finding the return date', (_, start, days, workWeek, returnDate) => {
    const dates = vacationDates({ start: date(start), days }, workWeek)

    expect(formatPlainDate(dates.returnDate)).toBe(returnDate)
  })

  it('rejects a week without a working day', () => {
    const noWork: WorkWeek = { paidRestDays: [0], otherDaysOff: [1, 2, 3, 4, 5, 6] }

    expect(() => vacationDates({ start: date('2027-05-03'), days: 14 }, noWork)).toThrow(RangeError)
  })

  it.each([
    ['2027-05-03', '2027-05-01', '2027-04-30'],
    ['2027-06-07', '2027-06-05', '2027-06-04'],
    ['2027-05-06', '2027-05-04', '2027-05-04'],
  ])('starting on %s must be paid by %s, so on %s', (start, legal, paidOn) => {
    const { paymentDue } = vacationDates({ start: date(start), days: 14 }, DEFAULT_WORK_WEEK)

    expect(formatPlainDate(paymentDue.legal)).toBe(legal)
    expect(formatPlainDate(paymentDue.date)).toBe(paidOn)
  })

  it.each([0, -1, 2.5])('rejects %s days', (days) => {
    const period = { start: date('2027-05-03'), days }

    expect(() => vacationDates(period, DEFAULT_WORK_WEEK)).toThrow(RangeError)
  })
})
