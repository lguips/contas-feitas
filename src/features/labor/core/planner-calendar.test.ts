import { describe, expect, it } from 'vitest'
import { plannerMarks } from './planner-calendar'
import { rankStarts, type PlannerOptions } from './vacation-planner'
import { DEFAULT_WORK_WEEK } from './vacation-rules'

const date = (month: number, day: number) => ({ year: 2027, month, day })

const OPTIONS: PlannerOptions = {
  year: 2027,
  workWeek: DEFAULT_WORK_WEEK,
  localHolidays: [date(1, 25)],
  countOptionalDays: true,
}

// De 11/02 a 19/02, emendando o Carnaval antes e o fim de semana depois.
const period = rankStarts(9, OPTIONS).find(({ start }) => start.month === 2 && start.day === 11)!
const markFor = plannerMarks([period], OPTIONS)

describe('plannerMarks', () => {
  it.each([
    ['a vacation day', date(2, 11), ['vacation'], 'Férias.'],
    ['a weekend of the vacation', date(2, 13), ['vacation', 'off'], 'Férias.'],
    [
      'an optional day glued before',
      date(2, 8),
      ['rest', 'optional'],
      'Descanso emendado. Ponto facultativo: Carnaval.',
    ],
    ['a weekend glued after', date(2, 20), ['rest', 'off'], 'Descanso emendado.'],
    ['a national holiday', date(4, 21), ['holiday'], 'Feriado: Tiradentes.'],
    ['a local holiday', date(1, 25), ['holiday'], 'Feriado local.'],
    ['an ordinary weekend', date(6, 12), ['off'], 'Folga.'],
  ])('marks %s', (_, day, kinds, note) => {
    expect(markFor(day)).toEqual({ kinds, note })
  })

  it('leaves a working day alone', () => {
    expect(markFor(date(6, 14))).toBeUndefined()
  })

  it('shows the holidays with no suggestion to draw', () => {
    expect(plannerMarks([], OPTIONS)(date(2, 9))?.kinds).toEqual(['optional'])
  })
})
