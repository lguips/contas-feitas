import { describe, expect, it } from 'vitest'
import { vacationMarks } from './vacation-calendar'
import { DEFAULT_WORK_WEEK, vacationDates, type VacationPeriod } from './vacation-rules'

const date = (month: number, day: number) => ({ year: 2027, month, day })

const marksFor = (period: VacationPeriod) =>
  vacationMarks(period, vacationDates(period, DEFAULT_WORK_WEEK), DEFAULT_WORK_WEEK)

// Nove dias a partir de segunda, 03/05: o caso do mockup.
const mark = marksFor({ start: date(5, 3), days: 9 })

describe('vacationMarks', () => {
  it('leaves a working day that could start the vacation without a mark', () => {
    expect(mark(date(5, 13))).toBeUndefined()
  })

  it('marks the days of the vacation, weekends included', () => {
    expect(mark(date(5, 3))).toEqual({ kinds: ['vacation'], note: 'Início das férias.' })
    expect(mark(date(5, 9))).toEqual({
      kinds: ['off', 'vacation'],
      note: 'Dia dentro das férias.',
    })
    expect(mark(date(5, 11))?.kinds).toEqual(['vacation'])
  })

  it('names a holiday that falls inside the vacation', () => {
    const mark = marksFor({ start: date(4, 12), days: 14 })

    expect(mark(date(4, 21))).toEqual({
      kinds: ['holiday', 'vacation'],
      note: 'Dia dentro das férias. Feriado: Tiradentes.',
    })
  })

  it('tags the payment deadline and the return', () => {
    expect(mark(date(4, 30))).toMatchObject({ tag: 'paga', kinds: ['payment', 'blocked'] })
    expect(mark(date(4, 30))?.note).toContain('Data-limite do pagamento das férias.')
    expect(mark(date(5, 12))).toEqual({
      kinds: ['return'],
      note: 'Volta ao trabalho.',
      tag: 'volta',
    })
  })

  it('strikes a working day that cannot start the vacation, with the reason', () => {
    expect(mark(date(5, 14))).toEqual({
      kinds: ['blocked'],
      note: 'Não pode começar na sexta: o domingo (repouso) é daqui a 2 dias.',
    })
  })

  it.each([
    [date(5, 16), ['off'], 'é dia de repouso'],
    [date(5, 15), ['off'], 'é dia de folga'],
    [date(5, 1), ['holiday', 'off'], 'Dia do Trabalho'],
  ])('explains %o without striking it', (day, kinds, reason) => {
    expect(mark(day)?.kinds).toEqual(kinds)
    expect(mark(day)?.note).toContain(reason)
  })
})
