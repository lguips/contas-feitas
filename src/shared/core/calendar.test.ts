import { describe, expect, it } from 'vitest'
import { dayLabel, monthDays, monthSummary, type DayMark, type MarkFor } from './calendar'
import { formatPlainDate } from './dates'

const marks =
  (byDay: Record<number, DayMark>): MarkFor =>
  (date) =>
    byDay[date.day]

describe('monthDays', () => {
  it.each([
    [2027, 2, 28],
    [2028, 2, 29],
    [2027, 4, 30],
    [2027, 12, 31],
  ])('lists every day of %i-%i', (year, month, length) => {
    const days = monthDays(year, month)

    expect(days).toHaveLength(length)
    expect(days[0]).toEqual({ year, month, day: 1 })
    expect(formatPlainDate(days[days.length - 1]!)).toBe(
      formatPlainDate({ year, month, day: length }),
    )
  })
})

describe('dayLabel', () => {
  it('writes the date in full', () => {
    const label = dayLabel({ year: 2027, month: 5, day: 14 })

    expect(label).toBe('sexta-feira, 14 de maio de 2027')
  })

  it('adds why the day is marked', () => {
    const label = dayLabel(
      { year: 2027, month: 5, day: 1 },
      { kinds: ['holiday'], note: 'Dia do Trabalho' },
    )

    expect(label).toBe('sábado, 1 de maio de 2027. Dia do Trabalho')
  })
})

describe('monthSummary', () => {
  const vacation: DayMark = { kinds: ['vacation'], note: 'Férias' }

  it('joins consecutive days with the same note', () => {
    const summary = monthSummary(
      2027,
      5,
      marks({
        1: { kinds: ['holiday'], note: 'Dia do Trabalho.' },
        3: vacation,
        4: vacation,
        5: vacation,
        27: { kinds: ['optional'], note: 'Corpus Christi' },
      }),
    )

    expect(summary).toBe('Maio de 2027. 1: Dia do Trabalho; 3 a 5: Férias; 27: Corpus Christi.')
  })

  it('keeps apart days with the same note that are not consecutive', () => {
    const summary = monthSummary(2027, 5, marks({ 3: vacation, 5: vacation }))

    expect(summary).toBe('Maio de 2027. 3: Férias; 5: Férias.')
  })

  it('leaves out the weekly day off, but not a holiday that falls on it', () => {
    const summary = monthSummary(
      2027,
      5,
      marks({
        1: { kinds: ['off', 'holiday'], note: 'Dia do Trabalho' },
        2: { kinds: ['off'], note: 'Folga' },
        4: { kinds: [], note: 'Pode começar' },
      }),
    )

    expect(summary).toBe('Maio de 2027. 1: Dia do Trabalho.')
  })

  it('says when nothing is marked', () => {
    const summary = monthSummary(2027, 6, () => undefined)

    expect(summary).toBe('Junho de 2027: nenhum dia marcado.')
  })
})
