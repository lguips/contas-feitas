import { describe, expect, it } from 'vitest'
import {
  addDays,
  compareDates,
  dayOfWeek,
  diffInDays,
  formatPlainDate,
  parsePlainDate,
} from './dates'

const date = (year: number, month: number, day: number) => ({ year, month, day })

describe('addDays', () => {
  it.each([
    ['within a month', date(2027, 5, 3), 8, date(2027, 5, 11)],
    ['over a month end', date(2027, 4, 30), 1, date(2027, 5, 1)],
    ['over a year end', date(2026, 12, 31), 1, date(2027, 1, 1)],
    ['back over a year start', date(2027, 1, 1), -1, date(2026, 12, 31)],
    ['into a leap day', date(2028, 2, 28), 1, date(2028, 2, 29)],
    ['past February in a common year', date(2027, 2, 28), 1, date(2027, 3, 1)],
    ['by zero', date(2027, 5, 3), 0, date(2027, 5, 3)],
    ['by a whole leap year', date(2028, 1, 1), 366, date(2029, 1, 1)],
  ])('moves %s', (_, start, days, expected) => {
    expect(addDays(start, days)).toEqual(expected)
  })

  it('does not change the given date', () => {
    const start = date(2027, 4, 30)

    addDays(start, 10)

    expect(start).toEqual(date(2027, 4, 30))
  })

  it('rejects a fraction of a day', () => {
    expect(() => addDays(date(2027, 5, 3), 1.5)).toThrow(RangeError)
  })
})

describe('dayOfWeek', () => {
  it.each([
    [date(2026, 11, 30), 1],
    [date(2026, 12, 20), 0],
    [date(2027, 5, 7), 5],
    [date(2027, 5, 8), 6],
    [date(2028, 2, 29), 2],
  ])('counts from Sunday as zero (%o)', (value, expected) => {
    expect(dayOfWeek(value)).toBe(expected)
  })
})

describe('diffInDays', () => {
  it.each([
    ['the same day', date(2027, 5, 3), date(2027, 5, 3), 0],
    ['a month end', date(2027, 1, 31), date(2027, 2, 1), 1],
    ['a common year', date(2027, 1, 1), date(2028, 1, 1), 365],
    ['a leap year', date(2028, 1, 1), date(2029, 1, 1), 366],
    ['an earlier end date', date(2027, 1, 1), date(2026, 12, 30), -2],
  ])('counts %s', (_, from, to, expected) => {
    expect(diffInDays(from, to)).toBe(expected)
  })
})

describe('compareDates', () => {
  const date = { year: 2027, month: 5, day: 10 }

  it.each([
    ['a later day', { year: 2027, month: 5, day: 11 }],
    ['a later month', { year: 2027, month: 6, day: 1 }],
    ['a later year', { year: 2028, month: 1, day: 1 }],
  ])('puts a date before %s', (_, later) => {
    expect(compareDates(date, later)).toBeLessThan(0)
    expect(compareDates(later, date)).toBeGreaterThan(0)
  })

  it('returns zero for the same day', () => {
    expect(compareDates(date, { ...date })).toBe(0)
  })
})

describe('parsePlainDate', () => {
  it.each([
    ['2027-05-03', date(2027, 5, 3)],
    ['2028-02-29', date(2028, 2, 29)],
    ['2000-02-29', date(2000, 2, 29)],
    ['0099-12-31', date(99, 12, 31)],
  ])('reads %s', (text, expected) => {
    expect(parsePlainDate(text)).toEqual(expected)
  })

  it.each([
    '',
    'abc',
    '03/05/2027',
    '2027-5-3',
    '2027-05-03T00:00:00Z',
    ' 2027-05-03',
    '2027-02-29',
    '2100-02-29',
    '2027-04-31',
    '2027-13-01',
    '2027-00-10',
    '2027-05-00',
  ])('rejects "%s"', (text) => {
    expect(parsePlainDate(text)).toBeNull()
  })
})

describe('formatPlainDate', () => {
  it.each([
    [date(2027, 5, 3), '2027-05-03'],
    [date(2027, 12, 25), '2027-12-25'],
    [date(99, 1, 1), '0099-01-01'],
  ])('writes %o with fixed width', (value, expected) => {
    expect(formatPlainDate(value)).toBe(expected)
  })
})
