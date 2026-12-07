import { describe, expect, it } from 'vitest'
import { dueDate } from './business-days'
import { formatPlainDate, parsePlainDate } from '@/shared/core/dates'

const dueOn = (legal: string) => formatPlainDate(dueDate(parsePlainDate(legal)!).date)

describe('dueDate', () => {
  it.each([
    ['a weekday', '2026-11-30', '2026-11-30'],
    ['a Saturday', '2026-12-19', '2026-12-18'],
    ['a Sunday', '2026-12-20', '2026-12-18'],
    ['a holiday', '2027-09-07', '2027-09-06'],
    ['a holiday on a Saturday', '2027-05-01', '2027-04-30'],
    ['a holiday that goes back to the year before', '2027-01-01', '2026-12-31'],
  ])('moves %s to the last business day up to it', (_, legal, expected) => {
    expect(dueOn(legal)).toBe(expected)
  })

  it('treats an optional day as a business day', () => {
    expect(dueOn('2027-02-09')).toBe('2027-02-09')
  })

  it('keeps the date given by the law', () => {
    expect(dueDate({ year: 2026, month: 12, day: 20 }).legal).toEqual({
      year: 2026,
      month: 12,
      day: 20,
    })
  })
})
