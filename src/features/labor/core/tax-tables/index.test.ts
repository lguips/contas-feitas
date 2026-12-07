import { describe, expect, it } from 'vitest'
import { taxTablesFor } from '.'
import { TAX_TABLES_2026 } from './2026'

describe('taxTablesFor', () => {
  it('returns the table of the requested year', () => {
    expect(taxTablesFor(2026)).toEqual({ tables: TAX_TABLES_2026, isFromEarlierYear: false })
  })

  it.each([2027, 2030])('falls back to the latest table for %i and flags it', (year) => {
    expect(taxTablesFor(year)).toEqual({ tables: TAX_TABLES_2026, isFromEarlierYear: true })
  })

  it.each([2025, 2026.5, Number.NaN])('rejects the year %s', (year) => {
    expect(() => taxTablesFor(year)).toThrow(RangeError)
  })
})

// A parcela a deduzir e a redução são feitas para não haver degrau na troca de faixa. Um número
// digitado errado abre um degrau, e estes testes o acusam.
describe('2026 income tax table', () => {
  const { brackets, reduction } = TAX_TABLES_2026.irrf
  const boundaries = brackets.slice(1).map((above, index) => [brackets[index]!, above] as const)

  it.each(boundaries)('has no step at the end of the bracket %o', (below, above) => {
    const taxBelow = below.upToCents * below.rate - below.deductionCents
    const taxAbove = below.upToCents * above.rate - above.deductionCents

    expect(Math.abs(taxAbove - taxBelow)).toBeLessThan(1)
  })

  it('has a reduction that starts at its maximum and ends at zero', () => {
    const partial = (incomeCents: number) =>
      reduction.partialBaseCents - reduction.partialRate * incomeCents

    expect(Math.abs(partial(reduction.fullUpToCents) - reduction.maxCents)).toBeLessThan(1)
    expect(Math.abs(partial(reduction.partialUpToCents))).toBeLessThan(1)
  })
})
