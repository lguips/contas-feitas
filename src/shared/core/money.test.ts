import { describe, expect, it } from 'vitest'
import { roundHalfUp, toCents } from './money'

describe('roundHalfUp', () => {
  it.each([
    [2.4, 2],
    [2.5, 3],
    [2.6, 3],
    [-2.4, -2],
    [-2.5, -3],
    [-2.6, -3],
  ])('rounds %s to %s, taking halves away from zero', (value, expected) => {
    expect(roundHalfUp(value)).toBe(expected)
  })

  it.each([0, 7, -7, 30_000_000])('keeps the integer %s unchanged', (value) => {
    expect(roundHalfUp(value)).toBe(value)
  })

  it('treats a half lost to float error as a half', () => {
    // 1.005 * 100 === 100.49999999999999
    expect(roundHalfUp(1.005 * 100)).toBe(101)
  })

  it('does not push up a value that is really below the half', () => {
    expect(roundHalfUp(100.4999)).toBe(100)
  })

  it('never returns negative zero', () => {
    expect(roundHalfUp(-0.2)).toBe(0)
  })
})

describe('toCents', () => {
  it.each([
    [1.005, 101],
    [0.615, 62],
    [-1.005, -101],
    [0.1 + 0.2, 30],
    [19.99, 1_999],
    [300_000, 30_000_000],
    [0, 0],
  ])('converts %s reais into %s cents', (reais, cents) => {
    expect(toCents(reais)).toBe(cents)
  })
})
