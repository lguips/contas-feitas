import { describe, expect, it } from 'vitest'
import { formatTerm, formatTermInYears, parseTerm } from './term'

describe('parseTerm', () => {
  it.each([
    ['360', 360],
    [' 12 ', 12],
    ['0', 0],
  ])('reads %j as %d months', (text, months) => {
    expect(parseTerm(text)).toBe(months)
  })

  it.each(['', '  ', 'abc', '12,5', '12.5', '-1', '1e3', '30 anos'])('rejects %j', (text) => {
    expect(parseTerm(text)).toBeNull()
  })
})

describe('formatTermInYears', () => {
  it.each([
    [12, '1 ano'],
    [13, '1 ano e 1 mês'],
    [18, '1 ano e 6 meses'],
    [24, '2 anos'],
    [360, '30 anos'],
    [419, '34 anos e 11 meses'],
  ])('writes %d months as %j', (months, text) => {
    expect(formatTermInYears(months)).toBe(text)
  })

  it.each([0, 1, 11, 12.5, NaN])('says nothing for %d', (months) => {
    expect(formatTermInYears(months)).toBeUndefined()
  })
})

describe('formatTerm', () => {
  it.each([
    [1, '1 mês'],
    [11, '11 meses'],
    [360, '30 anos'],
  ])('writes %d months as %j', (months, text) => {
    expect(formatTerm(months)).toBe(text)
  })
})
