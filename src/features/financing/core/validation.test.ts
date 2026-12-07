import { describe, expect, it } from 'vitest'
import { formatBRL } from '@/shared/core/money'
import { buildPriceSchedule } from './price'
import { monthlyToYearly, yearlyToMonthly } from './rates'
import { buildSacSchedule } from './sac'
import type { SimulationInput } from './types'
import { validateSimulation } from './validation'

const validInput: SimulationInput = {
  principalCents: 30_000_000,
  rate: 0.105,
  rateUnit: 'yearly',
  months: 360,
  extraMonthlyCents: 0,
}

function errorsFor(changes: Partial<SimulationInput>) {
  const result = validateSimulation({ ...validInput, ...changes })

  return result.ok ? {} : result.errors
}

const principalRange = `O valor financiado precisa ficar entre ${formatBRL(100_000)} e ${formatBRL(10_000_000_000)}.`
const monthsRange = 'O prazo precisa ser um número inteiro de 1 a 420 meses.'
const extraRange = `A amortização extra precisa ficar entre ${formatBRL(0)} e o valor financiado.`

describe('validateSimulation', () => {
  it('accepts a regular simulation', () => {
    expect(validateSimulation(validInput)).toEqual({ ok: true })
  })

  it.each<{ name: string; changes: Partial<SimulationInput> }>([
    { name: 'smallest principal', changes: { principalCents: 100_000 } },
    { name: 'largest principal', changes: { principalCents: 10_000_000_000 } },
    { name: 'shortest term', changes: { months: 1 } },
    { name: 'longest term', changes: { months: 420 } },
    { name: 'rate zero', changes: { rate: 0 } },
    { name: 'highest monthly rate', changes: { rate: 0.05, rateUnit: 'monthly' } },
    { name: 'highest yearly rate', changes: { rate: monthlyToYearly(0.05) } },
    { name: 'extra as large as the principal', changes: { extraMonthlyCents: 30_000_000 } },
  ])('accepts the limit: $name', ({ changes }) => {
    expect(validateSimulation({ ...validInput, ...changes })).toEqual({ ok: true })
  })

  it.each([99_999, 10_000_000_001, 0, -100_000, 100_000.5, Infinity])(
    'rejects a principal of %s cents',
    (principalCents) => {
      expect(errorsFor({ principalCents })).toEqual({ principalCents: principalRange })
    },
  )

  it.each([0, -12, 421, 12.5, Infinity])('rejects a term of %s months', (months) => {
    expect(errorsFor({ months })).toEqual({ months: monthsRange })
  })

  it.each([
    { rate: 0.0501, rateUnit: 'monthly', range: '0% e 5% ao mês' },
    { rate: -0.01, rateUnit: 'monthly', range: '0% e 5% ao mês' },
    { rate: 0.796, rateUnit: 'yearly', range: '0% e 79,58% ao ano' },
    { rate: Infinity, rateUnit: 'yearly', range: '0% e 79,58% ao ano' },
  ] as const)('rejects a $rateUnit rate of $rate', ({ rate, rateUnit, range }) => {
    expect(errorsFor({ rate, rateUnit })).toEqual({ rate: `A taxa precisa ficar entre ${range}.` })
  })

  it.each([-1, 30_000_001, 0.5])('rejects an extra of %s cents', (extraMonthlyCents) => {
    expect(errorsFor({ extraMonthlyCents })).toEqual({ extraMonthlyCents: extraRange })
  })

  it('asks for every empty field at once', () => {
    const errors = errorsFor({
      principalCents: NaN,
      rate: NaN,
      months: NaN,
      extraMonthlyCents: NaN,
    })

    expect(errors).toEqual({
      principalCents: 'Informe o valor financiado.',
      rate: 'Informe a taxa de juros.',
      months: 'Informe o prazo em meses.',
      extraMonthlyCents: 'Informe a amortização extra, ou zero.',
    })
  })

  // Sem um valor financiado válido, não há com o que comparar o extra.
  it('does not blame the extra when the principal is the wrong field', () => {
    const errors = errorsFor({ principalCents: 50_000, extraMonthlyCents: 60_000 })

    expect(errors).toEqual({ principalCents: principalRange })
  })

  it.each([
    { principalCents: 100_000, months: 420, rate: 0.05 },
    { principalCents: 10_000_000_000, months: 1, rate: 0 },
  ])(
    'only accepts what the schedules can calculate ($principalCents cents, $months months)',
    ({ principalCents, months, rate }) => {
      const input = { ...validInput, principalCents, months, rate: monthlyToYearly(rate) }
      const loan = { principalCents, months, monthlyRate: yearlyToMonthly(input.rate) }

      expect(validateSimulation(input)).toEqual({ ok: true })
      expect(() => buildPriceSchedule(loan)).not.toThrow()
      expect(() => buildSacSchedule(loan)).not.toThrow()
    },
  )
})
