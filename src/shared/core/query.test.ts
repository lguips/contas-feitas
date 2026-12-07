import { describe, expect, it } from 'vitest'
import { readCents, readText } from './query'

describe('readText', () => {
  it('keeps a single value', () => {
    expect(readText('abc')).toBe('abc')
  })

  it('reads a missing, repeated or valueless parameter as empty', () => {
    expect(readText(undefined)).toBe('')
    expect(readText(null)).toBe('')
    expect(readText(['1', '2'])).toBe('')
  })
})

describe('readCents', () => {
  it('reads reais with a decimal point', () => {
    expect(readCents('1500')).toBe(150_000)
    expect(readCents('1500.5')).toBe(150_050)
    expect(readCents('0.07')).toBe(7)
  })

  it.each(['', '1,5', '-1', '3e5', '0x10', '1.234', undefined])('refuses %s', (value) => {
    expect(readCents(value)).toBeNaN()
  })
})
