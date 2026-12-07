import { describe, expect, it } from 'vitest'
import { monthlyToYearly, yearlyToMonthly } from './rates'

describe('yearlyToMonthly', () => {
  it('converts by compound interest, not by dividing by 12', () => {
    // 10,5% a.a. é o caso realista do plano: 0,835516% a.m. (dividindo por 12 daria 0,875%).
    expect(yearlyToMonthly(0.105)).toBeCloseTo(0.00835516, 8)
  })

  it('keeps zero as zero', () => {
    expect(yearlyToMonthly(0)).toBe(0)
  })

  it.each([-0.01, Number.NaN, Number.POSITIVE_INFINITY])('rejects the rate %s', (rate) => {
    expect(() => yearlyToMonthly(rate)).toThrow(RangeError)
  })
})

describe('monthlyToYearly', () => {
  it('compounds the monthly rate over 12 months', () => {
    // 1% a.m. rende 12,682503% no ano, e não 12%.
    expect(monthlyToYearly(0.01)).toBeCloseTo(0.12682503, 8)
  })

  it('keeps zero as zero', () => {
    expect(monthlyToYearly(0)).toBe(0)
  })

  it.each([-0.01, Number.NaN, Number.POSITIVE_INFINITY])('rejects the rate %s', (rate) => {
    expect(() => monthlyToYearly(rate)).toThrow(RangeError)
  })
})

describe('round trip', () => {
  it.each([0.001, 0.00835516, 0.01, 0.05])('returns to the monthly rate %s', (rate) => {
    expect(yearlyToMonthly(monthlyToYearly(rate))).toBeCloseTo(rate, 12)
  })

  it.each([0.01, 0.105, 0.12, 0.7958])('returns to the yearly rate %s', (rate) => {
    expect(monthlyToYearly(yearlyToMonthly(rate))).toBeCloseTo(rate, 12)
  })
})
