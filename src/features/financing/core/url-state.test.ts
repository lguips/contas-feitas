import { describe, expect, it } from 'vitest'
import { DEFAULT_SIMULATION } from './defaults'
import { monthlyToYearly } from './rates'
import type { SimulationInput } from './types'
import { parseSimulation, serializeSimulation } from './url-state'
import { validateSimulation } from './validation'

const simulation: SimulationInput = {
  principalCents: 25_000_050,
  // A porcentagem dividida por 100, como o campo do formulário calcula: não é o mesmo float de 0.0099.
  rate: 0.99 / 100,
  rateUnit: 'monthly',
  months: 240,
  extraMonthlyCents: 50_000,
}

const query = { valor: '250000.5', taxa: '0.99', unidade: 'am', prazo: '240', extra: '500' }

describe('serializeSimulation', () => {
  it('writes reais with a decimal point and the rate as a percentage', () => {
    expect(serializeSimulation(simulation)).toEqual(query)
  })

  it('writes every parameter, even the ones left at their default', () => {
    expect(serializeSimulation(DEFAULT_SIMULATION)).toEqual({
      valor: '300000',
      taxa: '10.5',
      unidade: 'aa',
      prazo: '360',
      extra: '0',
    })
  })

  it.each([
    { rate: 0.07, taxa: '7' },
    { rate: 0.000_000_001, taxa: '0.0000001' },
    { rate: 0, taxa: '0' },
  ])('writes a rate of $rate without float noise or exponent', ({ rate, taxa }) => {
    expect(serializeSimulation({ ...simulation, rate, rateUnit: 'yearly' }).taxa).toBe(taxa)
  })

  it('refuses a simulation that did not pass validation', () => {
    expect(() => serializeSimulation({ ...simulation, months: NaN })).toThrow(RangeError)
  })
})

describe('parseSimulation', () => {
  it('reads every parameter', () => {
    expect(parseSimulation(query)).toEqual(simulation)
  })

  it.each<{ name: string; input: SimulationInput }>([
    { name: 'default', input: { ...DEFAULT_SIMULATION } },
    { name: 'cents and extra', input: simulation },
    { name: 'rate with float noise', input: { ...simulation, rate: 7 / 100, rateUnit: 'yearly' } },
    {
      name: 'smallest values',
      input: {
        principalCents: 100_000,
        rate: 0,
        rateUnit: 'yearly',
        months: 1,
        extraMonthlyCents: 1,
      },
    },
    {
      name: 'largest values',
      input: {
        principalCents: 10_000_000_000,
        rate: 0.05,
        rateUnit: 'monthly',
        months: 420,
        extraMonthlyCents: 10_000_000_000,
      },
    },
  ])('reads back what was written: $name', ({ input }) => {
    expect(parseSimulation(serializeSimulation(input))).toEqual(input)
  })

  it('opens the default simulation when there are no parameters', () => {
    expect(parseSimulation({})).toEqual(DEFAULT_SIMULATION)
  })

  it('returns a copy, so changing it does not change the default', () => {
    expect(parseSimulation({})).not.toBe(DEFAULT_SIMULATION)
  })

  it.each([
    { name: 'valor', field: 'principalCents' },
    { name: 'prazo', field: 'months' },
    { name: 'extra', field: 'extraMonthlyCents' },
  ] as const)('uses the default only for the missing $name', ({ name, field }) => {
    const { [name]: _, ...rest } = query

    expect(parseSimulation(rest)).toEqual({ ...simulation, [field]: DEFAULT_SIMULATION[field] })
  })

  it.each([
    { name: 'valor', value: 'abc', field: 'principalCents' },
    { name: 'valor', value: '', field: 'principalCents' },
    { name: 'valor', value: '300.000,00', field: 'principalCents' },
    { name: 'valor', value: '300000.005', field: 'principalCents' },
    { name: 'valor', value: '3e5', field: 'principalCents' },
    { name: 'valor', value: '999.99', field: 'principalCents' },
    { name: 'valor', value: '100000000.01', field: 'principalCents' },
    { name: 'prazo', value: '12.5', field: 'months' },
    { name: 'prazo', value: '0', field: 'months' },
    { name: 'prazo', value: '421', field: 'months' },
    { name: 'extra', value: '-1', field: 'extraMonthlyCents' },
    { name: 'extra', value: '250000.51', field: 'extraMonthlyCents' },
  ] as const)(
    'uses the default for an invalid or out of range $name: "$value"',
    ({ name, value, field }) => {
      const parsed = parseSimulation({ ...query, [name]: value })

      expect(parsed).toEqual({ ...simulation, [field]: DEFAULT_SIMULATION[field] })
    },
  )

  // O vue-router entrega `null` para "?valor" e uma lista para um parâmetro repetido.
  it.each([null, ['250000', '300000']])('ignores a value that is not a text: %s', (valor) => {
    expect(parseSimulation({ ...query, valor }).principalCents).toBe(
      DEFAULT_SIMULATION.principalCents,
    )
  })

  it.each([
    { name: 'missing rate', changes: { taxa: undefined } },
    { name: 'unreadable rate', changes: { taxa: 'abc' } },
    { name: 'monthly rate above the limit', changes: { taxa: '10.5' } },
    { name: 'unknown unit', changes: { unidade: 'ad' } },
    { name: 'empty unit', changes: { unidade: '' } },
  ])('drops rate and unit together: $name', ({ changes }) => {
    const parsed = parseSimulation({ ...query, ...changes })

    expect(parsed).toEqual({
      ...simulation,
      rate: DEFAULT_SIMULATION.rate,
      rateUnit: DEFAULT_SIMULATION.rateUnit,
    })
  })

  it('reads a rate without a unit as a yearly one', () => {
    const parsed = parseSimulation({ taxa: '12' })

    expect(parsed).toEqual({ ...DEFAULT_SIMULATION, rate: 0.12, rateUnit: 'yearly' })
  })

  it('checks the extra against the principal that is actually used', () => {
    const parsed = parseSimulation({ valor: '500', extra: '400000' })

    expect(parsed).toEqual(DEFAULT_SIMULATION)
  })

  it('accepts an extra larger than the default principal when the link asks for more', () => {
    const parsed = parseSimulation({ valor: '500000', extra: '400000' })

    expect(parsed.extraMonthlyCents).toBe(40_000_000)
  })

  it.each([
    {},
    { valor: '1', taxa: '999', unidade: 'am', prazo: '999', extra: '999999999' },
    { valor: '1000', extra: '300000' },
    { taxa: String(monthlyToYearly(0.05) * 100), unidade: 'am' },
  ])('always returns a valid simulation: %o', (input) => {
    expect(validateSimulation(parseSimulation(input))).toEqual({ ok: true })
  })
})
