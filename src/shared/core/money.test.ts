import { describe, expect, it } from 'vitest'
import {
  formatAmount,
  formatBRL,
  parseBRL,
  roundHalfUp,
  toCents,
  formatCompactReais,
} from './money'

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

describe('formatBRL', () => {
  // O Intl separa o "R$" do número com um espaço não separável.
  it.each([
    [0, 'R$ 0,00'],
    [5, 'R$ 0,05'],
    [100_000, 'R$ 1.000,00'],
    [30_000_050, 'R$ 300.000,50'],
    [-123_456, '-R$ 1.234,56'],
  ])('formats %s cents as %s', (cents, text) => {
    expect(formatBRL(cents)).toBe(text)
  })
})

describe('parseBRL', () => {
  it.each([
    ['300.000,50', 30_000_050],
    ['300000,50', 30_000_050],
    ['1.000', 100_000],
    ['1000,5', 100_050],
    ['R$ 10', 1_000],
    ['R$10,00', 1_000],
    ['  10  ', 1_000],
    ['0', 0],
    ['0,05', 5],
    ['1,15', 115],
    ['100.000.000,00', 10_000_000_000],
  ])('reads "%s" as %s cents', (text, cents) => {
    expect(parseBRL(text)).toBe(cents)
  })

  it.each([
    '',
    '   ',
    'R$',
    'abc',
    '10 reais',
    '1.5',
    '1.00',
    '1.0000',
    '1000.000',
    '1,000',
    '10,',
    ',50',
    '1,2,3',
    '-10',
    '1e3',
    '99999999999999999',
  ])('returns null for "%s"', (text) => {
    expect(parseBRL(text)).toBeNull()
  })

  it.each([0, 5, 199, 100_000, 30_000_050])('reads back what formatBRL wrote for %s', (cents) => {
    expect(parseBRL(formatBRL(cents))).toBe(cents)
  })
})

describe('formatCompactReais', () => {
  it.each([
    [0, '0'],
    [50_000, '500'],
    [30_000_000, '300 mil'],
    [150_000_000, '1,5 mi'],
    [10_000_000_000, '100 mi'],
  ])('writes %d cents as %j', (cents, text) => {
    // Intl separates the number from the unit with a non-breaking space.
    expect(formatCompactReais(cents).replace(/\s/g, ' ')).toBe(text)
  })
})

describe('formatAmount', () => {
  it.each([
    [30_000_050, '300.000,50'],
    [5, '0,05'],
    [0, '0,00'],
  ])('writes %i cents as %s, without the currency sign', (cents, expected) => {
    expect(formatAmount(cents)).toBe(expected)
  })
})
