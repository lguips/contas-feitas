import { describe, expect, it } from 'vitest'
import { grossFromNet } from './gross-from-net'
import { netSalary, type NetSalaryInput } from './net-salary'

type Profile = Omit<NetSalaryInput, 'salaryCents'>

const NO_DEDUCTIONS: Profile = {
  year: 2026,
  averageExtrasCents: 0,
  dependents: 0,
  alimonyCents: 0,
  transitCostCents: 0,
  otherDeductionsCents: 0,
}

const SCENARIOS: [string, Profile][] = [
  ['no deductions', NO_DEDUCTIONS],
  ['transit voucher', { ...NO_DEDUCTIONS, transitCostCents: 500_000 }],
  ['dependents and alimony', { ...NO_DEDUCTIONS, dependents: 2, alimonyCents: 123_457 }],
  [
    'everything at once',
    {
      year: 2026,
      averageExtrasCents: 71_341,
      dependents: 1,
      alimonyCents: 37_913,
      transitCostCents: 30_000,
      otherDeductionsCents: 35_000,
    },
  ],
]

const netOf = (profile: Profile, salaryCents: number) =>
  netSalary({ ...profile, salaryCents }).netCents

// O que a busca supõe sobre o líquido, medido centavo a centavo no trecho.
function measure(profile: Profile, fromCents: number, toCents: number) {
  let previous = netOf(profile, fromCents)
  let highest = previous
  let largestRise = 0
  let largestDrop = 0

  for (let salaryCents = fromCents + 1; salaryCents <= toCents; salaryCents++) {
    const net = netOf(profile, salaryCents)
    largestRise = Math.max(largestRise, net - previous)
    highest = Math.max(highest, net)
    largestDrop = Math.max(largestDrop, highest - net)
    previous = net
  }

  return { largestRise, largestDrop }
}

describe('net salary as the gross grows', () => {
  // Começo da redução do IR e o degrau da dispensa, depois os limites das faixas do INSS e o fim
  // da redução.
  const RANGES = [
    [495_000, 520_000],
    [160_000, 165_000],
    [288_000, 293_000],
    [433_000, 438_000],
    [733_000, 737_000],
    [845_000, 850_000],
  ] as const

  it.each(SCENARIOS)('rises at most 1 cent per cent and drops at most R$ 10,01: %s', (_, input) => {
    for (const [fromCents, toCents] of RANGES) {
      const { largestRise, largestDrop } = measure(input, fromCents, toCents)

      expect(largestRise).toBeLessThanOrEqual(1)
      expect(largestDrop).toBeLessThanOrEqual(1_001)
    }
  })
})

describe('grossFromNet', () => {
  it.each([
    [150_000, 162_163],
    [400_000, 442_036],
    [451_500, 501_920],
    [500_000, 605_428],
    [800_000, 1_076_915],
  ])('finds the smallest salary for a net of %i cents', (targetNetCents, salaryCents) => {
    const result = grossFromNet(targetNetCents, NO_DEDUCTIONS)

    expect(result.salaryCents).toBe(salaryCents)
    expect(result.salary.netCents).toBe(targetNetCents)
  })

  it.each(SCENARIOS)('closes net to gross to net to the cent: %s', (_, input) => {
    for (let targetNetCents = 100_000; targetNetCents <= 3_000_000; targetNetCents += 9_973) {
      const { salaryCents, salary } = grossFromNet(targetNetCents, input)

      expect(salary.netCents).toBe(targetNetCents)
      expect(salary).toEqual(netSalary({ ...input, salaryCents }))
    }
  })

  // Compara com a busca exaustiva em volta do degrau de R$ 10,01, onde a busca binária erraria.
  it.each(SCENARIOS)('skips no smaller salary around the tax step: %s', (_, input) => {
    const smallest = new Map<number, number>()
    for (let salaryCents = 480_000; salaryCents <= 520_000; salaryCents++) {
      const net = netOf(input, salaryCents)
      if (!smallest.has(net)) smallest.set(net, salaryCents)
    }
    const stepNetCents = netOf(input, 502_000)

    for (let target = stepNetCents - 1_500; target <= stepNetCents + 1_500; target += 7) {
      expect(grossFromNet(target, input).salaryCents).toBe(smallest.get(target))
    }
  })

  it('adds the extras on top of the salary found', () => {
    const input = { ...NO_DEDUCTIONS, averageExtrasCents: 60_000 }

    const { salaryCents, salary } = grossFromNet(400_000, input)

    expect(salary.grossCents).toBe(salaryCents + 60_000)
    expect(salary.netCents).toBe(400_000)
  })

  it('needs no salary when the extras alone pay more than the target', () => {
    const result = grossFromNet(100_000, { ...NO_DEDUCTIONS, averageExtrasCents: 300_000 })

    expect(result.salaryCents).toBe(0)
    expect(result.salary.netCents).toBe(275_140)
  })

  it('covers deductions larger than the target', () => {
    const result = grossFromNet(0, { ...NO_DEDUCTIONS, otherDeductionsCents: 200_000 })

    expect(result.salary.netCents).toBe(0)
    expect(result.salaryCents).toBeGreaterThan(200_000)
  })

  it.each([-1, 100.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects a target of %s', (target) => {
    expect(() => grossFromNet(target, NO_DEDUCTIONS)).toThrow(RangeError)
  })
})
