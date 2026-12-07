import { describe, expect, it } from 'vitest'
import { diffInDays, formatPlainDate, parsePlainDate, type PlainDate } from '@/shared/core/dates'
import {
  rankStarts,
  suggestVacations,
  type PlannedPeriod,
  type PlannerOptions,
} from './vacation-planner'
import { DEFAULT_WORK_WEEK, scheduleProblem, startRestriction } from './vacation-rules'

function date(iso: string): PlainDate {
  const parsed = parsePlainDate(iso)

  if (!parsed) throw new Error(`invalid date in test: ${iso}`)

  return parsed
}

const OPTIONS: PlannerOptions = {
  year: 2027,
  workWeek: DEFAULT_WORK_WEEK,
  localHolidays: [],
  countOptionalDays: false,
}
const WITH_OPTIONAL_DAYS: PlannerOptions = { ...OPTIONS, countOptionalDays: true }

const SPLITS = [[30], [20, 10], [15, 15], [14, 8, 8], [9, 7, 14], [9]]

const startingOn = (periods: readonly PlannedPeriod[], iso: string) =>
  periods.find((period) => formatPlainDate(period.start) === iso)

// Segunda de Carnaval de 2027: quem descansa nela emendou o Carnaval.
const touchesCarnival = ({ restStart, restEnd }: PlannedPeriod) =>
  formatPlainDate(restStart) <= '2027-02-08' && formatPlainDate(restEnd) >= '2027-02-08'

describe('rankStarts', () => {
  it('never starts before the earliest start', () => {
    const earliestStart = date('2027-09-06')
    const starts = rankStarts(9, { ...OPTIONS, earliestStart }).map(({ start }) =>
      formatPlainDate(start),
    )

    expect(starts.length).toBeGreaterThan(0)
    expect(starts.every((start) => start >= '2027-09-06')).toBe(true)
  })

  it('has nothing to offer in a year before the earliest start', () => {
    const options = { ...OPTIONS, earliestStart: date('2028-01-06') }

    expect(suggestVacations([14, 8, 8], options)).toEqual([])
  })

  it('counts the days off glued before and after the vacation', () => {
    const period = startingOn(rankStarts(9, WITH_OPTIONAL_DAYS), '2027-02-11')

    expect(period).toEqual({
      start: date('2027-02-11'),
      days: 9,
      lastDay: date('2027-02-19'),
      restStart: date('2027-02-06'),
      restEnd: date('2027-02-21'),
      restDays: 16,
      gainedDays: 7,
    })
  })

  it('does not count optional days when they are off', () => {
    const period = startingOn(rankStarts(9, OPTIONS), '2027-02-11')

    expect(period?.restStart).toEqual(date('2027-02-11'))
    expect(period?.gainedDays).toBe(2)
  })

  it('does not start on an optional day the company gives off', () => {
    expect(startingOn(rankStarts(9, OPTIONS), '2027-02-08')).toBeDefined()
    expect(startingOn(rankStarts(9, WITH_OPTIONAL_DAYS), '2027-02-08')).toBeUndefined()
  })

  it('orders by the days gained and then by the earliest date', () => {
    // Ganho invertido e depois a data: a ordem alfabética desta chave é a ordem esperada.
    const keys = rankStarts(14, OPTIONS).map(
      ({ gainedDays, start }) => `${99 - gainedDays} ${formatPlainDate(start)}`,
    )

    expect(keys).toEqual([...keys].sort())
  })

  it('only starts inside the chosen year, even when the rest goes past it', () => {
    const periods = rankStarts(5, OPTIONS)

    expect(periods.every((period) => period.start.year === 2027)).toBe(true)
    expect(startingOn(periods, '2027-12-27')?.restEnd).toEqual(date('2028-01-02'))
  })

  it('counts a local holiday as a day off', () => {
    const options = { ...OPTIONS, localHolidays: [date('2027-06-14')] }

    const period = startingOn(rankStarts(5, options), '2027-06-15')

    expect(period?.restStart).toEqual(date('2027-06-12'))
  })

  it.each(['2027-06-14', '2027-06-15', '2027-06-16'])(
    'does not start on %s with a local holiday on the 16th',
    (iso) => {
      const options = { ...OPTIONS, localHolidays: [date('2027-06-16')] }

      expect(startingOn(rankStarts(5, OPTIONS), iso)).toBeDefined()
      expect(startingOn(rankStarts(5, options), iso)).toBeUndefined()
    },
  )

  it.each([0, -3, 4.5])('rejects %s days', (days) => {
    expect(() => rankStarts(days, OPTIONS)).toThrow(RangeError)
  })
})

describe('suggestVacations', () => {
  const settings: [string, PlannerOptions][] = [
    ['holidays only', OPTIONS],
    ['optional days', WITH_OPTIONAL_DAYS],
    ['local holidays', { ...OPTIONS, localHolidays: [date('2027-06-14'), date('2027-08-18')] }],
    ['only Sunday off', { ...OPTIONS, workWeek: { paidRestDays: [0], otherDaysOff: [] } }],
  ]

  describe.each(settings)('with %s', (_, options) => {
    it.each(SPLITS)('only suggests allowed dates for %j', (...split) => {
      const suggestions = suggestVacations(split, options)

      expect(suggestions.length).toBeGreaterThan(0)

      for (const { periods } of suggestions) {
        const total = split.reduce((sum, days) => sum + days, 0)

        expect(scheduleProblem(periods, total)).toBeNull()

        for (const { start } of periods) {
          expect(startRestriction(start, options.workWeek, options.localHolidays)).toBeNull()
        }
      }
    })
  })

  it.each(SPLITS)('puts a rest around Carnival at the top for %j', (...split) => {
    const [best] = suggestVacations(split, WITH_OPTIONAL_DAYS)

    expect(best?.periods.some(touchesCarnival)).toBe(true)
  })

  it.each(SPLITS.filter((split) => split.length > 1))(
    'leaves at least one working day between the periods of %j',
    (...split) => {
      for (const { periods } of suggestVacations(split, WITH_OPTIONAL_DAYS)) {
        periods.slice(1).forEach((period, index) => {
          expect(diffInDays(periods[index]!.restEnd, period.start)).toBeGreaterThan(1)
        })
      }
    },
  )

  it.each([
    [20, 10],
    [15, 15],
  ])('finds the same best gain as trying every pair for %i + %i', (first, second) => {
    const others = rankStarts(second, WITH_OPTIONAL_DAYS)
    let exact = 0

    for (const a of rankStarts(first, WITH_OPTIONAL_DAYS)) {
      for (const b of others) {
        const [early, late] = diffInDays(a.start, b.start) > 0 ? [a, b] : [b, a]

        if (diffInDays(early.restEnd, late.start) > 1) {
          exact = Math.max(exact, a.gainedDays + b.gainedDays)
        }
      }
    }

    expect(suggestVacations([first, second], WITH_OPTIONAL_DAYS)[0]?.gainedDays).toBe(exact)
  })

  it('adds up the rest of every period', () => {
    const [best] = suggestVacations([14, 8, 8], WITH_OPTIONAL_DAYS)
    const sum = (pick: (period: PlannedPeriod) => number) =>
      best!.periods.reduce((total, period) => total + pick(period), 0)

    expect(best?.restDays).toBe(sum((period) => period.restDays))
    expect(best?.gainedDays).toBe(sum((period) => period.gainedDays))
  })

  it('gives up to 10 suggestions that do not repeat a start date', () => {
    const suggestions = suggestVacations([14, 8, 8], OPTIONS)
    const starts = suggestions.flatMap(({ periods }) =>
      periods.map((period) => formatPlainDate(period.start)),
    )

    expect(suggestions).toHaveLength(10)
    expect(new Set(starts).size).toBe(starts.length)
  })

  it('suggests nothing when no day is worked', () => {
    const workWeek = { paidRestDays: [0], otherDaysOff: [1, 2, 3, 4, 5, 6] } as const

    expect(suggestVacations([30], { ...OPTIONS, workWeek })).toEqual([])
  })

  it.each([[[]], [[10, 10]], [[14, 6, 5, 5]], [[14, 12, 4]]])('rejects the split %j', (split) => {
    expect(() => suggestVacations(split, OPTIONS)).toThrow(RangeError)
  })
})
