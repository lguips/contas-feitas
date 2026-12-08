import { describe, expect, it } from 'vitest'
import { inssByBracket, inssContribution } from './inss'
import { TAX_TABLES_2026 } from './tax-tables/2026'

const contribution = (grossCents: number) => inssContribution(grossCents, TAX_TABLES_2026.inss)

describe('inssContribution', () => {
  it.each([
    [162_100, 12_158],
    [300_000, 24_860],
    [500_000, 50_151],
    [600_000, 64_151],
    [847_555, 98_809],
    [1_000_000, 98_809],
  ])('matches the hand-calculated value for %i cents', (grossCents, expected) => {
    expect(contribution(grossCents)).toBe(expected)
  })

  it.each([
    [0, 0],
    [1, 0],
    [162_101, 12_158],
    [290_284, 23_694],
    [435_427, 41_111],
    [847_554, 98_809],
    [847_556, 98_809],
  ])('handles the bracket edge at %i cents', (grossCents, expected) => {
    expect(contribution(grossCents)).toBe(expected)
  })

  it('rounds half a cent up', () => {
    // 7,5% de R$ 1,00 são 7,5 centavos.
    expect(contribution(100)).toBe(8)
  })

  it('never decreases as the salary grows and stops at the ceiling', () => {
    let previous = 0

    for (let grossCents = 0; grossCents <= 1_000_000; grossCents += 97) {
      const current = contribution(grossCents)

      expect(current).toBeGreaterThanOrEqual(previous)
      expect(current).toBeLessThanOrEqual(98_809)
      previous = current
    }
  })

  it.each([-1, 100.5, Number.NaN, Infinity])('rejects %s cents', (grossCents) => {
    expect(() => contribution(grossCents)).toThrow(RangeError)
  })
})

describe('inssByBracket', () => {
  const slices = (grossCents: number) => inssByBracket(grossCents, TAX_TABLES_2026.inss)

  it('splits the salary and the contribution across the brackets', () => {
    expect(slices(600_000)).toEqual([
      { upToCents: 162_100, rate: 0.075, sliceCents: 162_100, contributionCents: 12_158 },
      { upToCents: 290_284, rate: 0.09, sliceCents: 128_184, contributionCents: 11_536 },
      { upToCents: 435_427, rate: 0.12, sliceCents: 145_143, contributionCents: 17_417 },
      { upToCents: 847_555, rate: 0.14, sliceCents: 164_573, contributionCents: 23_040 },
    ])
  })

  it('leaves the brackets above the salary at zero', () => {
    expect(slices(200_000).map((slice) => slice.sliceCents)).toEqual([162_100, 37_900, 0, 0])
  })

  it('always adds up to the total contribution', () => {
    for (let grossCents = 0; grossCents <= 1_000_000; grossCents += 97) {
      const sum = slices(grossCents).reduce((total, slice) => total + slice.contributionCents, 0)

      expect(sum).toBe(contribution(grossCents))
    }
  })
})
