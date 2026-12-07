import { describe, expect, it } from 'vitest'
import { dayOfWeek, formatPlainDate, type PlainDate } from '@/shared/core/dates'
import { easterSunday, nationalHolidays, optionalDays } from './holidays'

const dates = (days: { date: PlainDate }[]) => days.map(({ date }) => formatPlainDate(date))

describe('easterSunday', () => {
  it.each([
    '2000-04-23',
    '2001-04-15',
    '2002-03-31',
    '2003-04-20',
    '2004-04-11',
    '2005-03-27',
    '2006-04-16',
    '2007-04-08',
    '2008-03-23',
    '2009-04-12',
    '2010-04-04',
    '2011-04-24',
    '2012-04-08',
    '2013-03-31',
    '2014-04-20',
    '2015-04-05',
    '2016-03-27',
    '2017-04-16',
    '2018-04-01',
    '2019-04-21',
    '2020-04-12',
    '2021-04-04',
    '2022-04-17',
    '2023-04-09',
    '2024-03-31',
    '2025-04-20',
    '2026-04-05',
    '2027-03-28',
    '2028-04-16',
    '2029-04-01',
    '2030-04-21',
    '2031-04-13',
    '2032-03-28',
    '2033-04-17',
    '2034-04-09',
    '2035-03-25',
  ])('falls on %s', (expected) => {
    const year = Number(expected.slice(0, 4))

    expect(formatPlainDate(easterSunday(year))).toBe(expected)
  })

  // Os extremos do intervalo possível e os anos em que a versão ingênua do cálculo erra.
  it.each(['1818-03-22', '1954-04-18', '1981-04-19', '2038-04-25', '2049-04-18'])(
    'handles the edge case of %s',
    (expected) => {
      const year = Number(expected.slice(0, 4))

      expect(formatPlainDate(easterSunday(year))).toBe(expected)
    },
  )

  it.each([1582, 2027.5, Number.NaN])('rejects the year %s', (year) => {
    expect(() => easterSunday(year)).toThrow(RangeError)
  })
})

describe('nationalHolidays', () => {
  it('matches the 2026 federal ordinance', () => {
    expect(dates(nationalHolidays(2026))).toEqual([
      '2026-01-01',
      '2026-04-03',
      '2026-04-21',
      '2026-05-01',
      '2026-09-07',
      '2026-10-12',
      '2026-11-02',
      '2026-11-15',
      '2026-11-20',
      '2026-12-25',
    ])
  })

  it('lists the 2027 holidays in date order', () => {
    expect(dates(nationalHolidays(2027))).toEqual([
      '2027-01-01',
      '2027-03-26',
      '2027-04-21',
      '2027-05-01',
      '2027-09-07',
      '2027-10-12',
      '2027-11-02',
      '2027-11-15',
      '2027-11-20',
      '2027-12-25',
    ])
  })

  it.each([
    ['Confraternização Universal', '2027-01-01', 5],
    ['Paixão de Cristo', '2027-03-26', 5],
    ['Dia Nacional de Zumbi e da Consciência Negra', '2027-11-20', 6],
  ])('places %s on %s', (name, expectedDate, weekday) => {
    const holiday = nationalHolidays(2027).find((day) => day.name === name)!

    expect(formatPlainDate(holiday.date)).toBe(expectedDate)
    expect(dayOfWeek(holiday.date)).toBe(weekday)
  })

  it.each([
    [2023, false],
    [2024, true],
  ])('counts Black Consciousness Day from 2024 on (%i)', (year, expected) => {
    expect(dates(nationalHolidays(year)).includes(`${year}-11-20`)).toBe(expected)
  })

  it('cites the law behind each holiday', () => {
    expect(nationalHolidays(2027).every(({ legalBasis }) => legalBasis.length > 0)).toBe(true)
  })

  it('rejects years before the current list of laws', () => {
    expect(() => nationalHolidays(2002)).toThrow(RangeError)
  })
})

describe('optionalDays', () => {
  it.each([
    [2026, ['2026-02-16', '2026-02-17', '2026-02-18', '2026-06-04']],
    [2027, ['2027-02-08', '2027-02-09', '2027-02-10', '2027-05-27']],
  ])('derives Carnival, Ash Wednesday and Corpus Christi from Easter (%i)', (year, expected) => {
    expect(dates(optionalDays(year))).toEqual(expected)
  })

  it('stays apart from the national holidays', () => {
    const holidays = new Set(dates(nationalHolidays(2027)))

    expect(dates(optionalDays(2027)).filter((day) => holidays.has(day))).toEqual([])
  })
})
