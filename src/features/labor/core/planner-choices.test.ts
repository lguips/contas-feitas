import { describe, expect, it } from 'vitest'
import { emptyMessage, noticeNote, splitChoices, yearChoices } from './planner-choices'
import { splitProblem } from './vacation-rules'
import { DAYS_TO_TAKE_OPTIONS } from './validation'

const date = (year: number, month: number, day: number) => ({ year, month, day })

describe('splitChoices', () => {
  it.each(DAYS_TO_TAKE_OPTIONS)('offers only valid ways to split %i days', (days) => {
    const choices = splitChoices(days, [days])

    expect(choices[0]).toEqual([days])
    expect(choices.map((split) => splitProblem(split, days))).toEqual(choices.map(() => null))
  })

  it('adds the split of a link that is not among them', () => {
    expect(splitChoices(30, [9, 7, 14])[4]).toEqual([9, 7, 14])
    expect(splitChoices(30, [15, 15])).toHaveLength(4)
  })
})

describe('yearChoices', () => {
  it.each([
    [2027, 2027, [2027, 2028]],
    [2027, 2031, [2027, 2028, 2031]],
    [2027, 2026, [2026, 2027, 2028]],
    [2035, 2035, [2035]],
  ])('offers from %i with %i chosen', (first, selected, years) => {
    expect(yearChoices(first, selected)).toEqual(years)
  })
})

describe('noticeNote', () => {
  it('says from which day the year was searched', () => {
    expect(noticeNote(2027, date(2027, 1, 6))).toContain('a partir de 06/01')
    expect(noticeNote(2027, date(2027, 3, 1))).toContain('a partir de 01/03')
  })

  it('says nothing about a year searched whole', () => {
    expect(noticeNote(2028, date(2027, 1, 6))).toBeUndefined()
    expect(noticeNote(2027, date(2027, 1, 1))).toBeUndefined()
  })
})

describe('emptyMessage', () => {
  it('tells a year that is over from a split that does not fit', () => {
    expect(emptyMessage(2026, date(2027, 1, 6))).toContain('Não dá mais para marcar férias em 2026')
    expect(emptyMessage(2027, date(2027, 1, 6))).toContain('Nenhuma data de 2027')
  })
})
