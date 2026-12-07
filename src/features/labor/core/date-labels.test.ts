import { describe, expect, it } from 'vitest'
import { formatDayMonth, formatShortWeekdayDate, formatWeekdayDate } from './date-labels'

describe('date labels', () => {
  it.each([
    [{ year: 2027, month: 5, day: 3 }, '03/05', 'segunda, 03/05', 'seg, 03/05'],
    [{ year: 2027, month: 12, day: 25 }, '25/12', 'sábado, 25/12', 'sáb, 25/12'],
  ])('writes %o with and without the weekday', (date, dayMonth, long, short) => {
    expect(formatDayMonth(date)).toBe(dayMonth)
    expect(formatWeekdayDate(date)).toBe(long)
    expect(formatShortWeekdayDate(date)).toBe(short)
  })
})
