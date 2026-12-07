import { describe, expect, it } from 'vitest'
import { buildPriceSchedule } from './price'
import { yearlyToMonthly } from './rates'
import { buildSacSchedule } from './sac'
import type { Installment } from './types'

// Os invariantes da seção 4 do PLANO.md: valem para qualquer entrada válida, não só para as
// tabelas de referência.

const realisticLoan = {
  principalCents: 30_000_000,
  monthlyRate: yearlyToMonthly(0.105),
  months: 360,
}

const loans = [
  { principalCents: 100_000, monthlyRate: 0.01, months: 1 },
  { principalCents: 100_000, monthlyRate: 0.01, months: 2 },
  { principalCents: 100_000, monthlyRate: 0.01, months: 3 },
  // Aqui a parcela Price arredondada quita a dívida antes do prazo.
  { principalCents: 100_000, monthlyRate: 0.01, months: 420 },
  // O extremo dos limites: a parcela Price quase só paga juros.
  { principalCents: 100_000, monthlyRate: 0.05, months: 420 },
  { principalCents: 100_000, monthlyRate: 0, months: 7 },
  { principalCents: 30_000_000, monthlyRate: 0, months: 360 },
  { principalCents: 4_567_891, monthlyRate: 0.0001, months: 48 },
  { principalCents: 10_000_000_000, monthlyRate: 0.02, months: 420 },
  realisticLoan,
]

// Cada empréstimo roda sem extra, com extra pequeno, médio e do tamanho da dívida.
const scenarios = loans.flatMap((loan) =>
  [
    0,
    Math.floor(loan.principalCents / 1_000),
    Math.floor(loan.principalCents / 50),
    loan.principalCents,
  ].map((extraMonthlyCents) => ({ ...loan, extraMonthlyCents })),
)

const scenarioName = 'P=$principalCents i=$monthlyRate n=$months extra=$extraMonthlyCents'

function sum(installments: Installment[], pick: (installment: Installment) => number): number {
  return installments.reduce((total, installment) => total + pick(installment), 0)
}

describe.each([
  { system: 'Price', build: buildPriceSchedule },
  { system: 'SAC', build: buildSacSchedule },
])('schedule invariants ($system)', ({ build }) => {
  describe.each(scenarios)('with %o', (scenario) => {
    const schedule = build(scenario)

    it('repays exactly the principal in amortizations and extras', () => {
      const repaid = sum(schedule.installments, (i) => i.amortizationCents + i.extraCents)

      expect(repaid).toBe(scenario.principalCents)
    })

    it('ends with a zero balance', () => {
      expect(schedule.installments[schedule.installments.length - 1]?.balanceCents).toBe(0)
    })

    it('adds up to the principal plus the total interest', () => {
      expect(schedule.totalPaidCents).toBe(scenario.principalCents + schedule.totalInterestCents)
      expect(schedule.totalPaidCents).toBe(
        sum(schedule.installments, (i) => i.paymentCents + i.extraCents),
      )
      expect(schedule.totalInterestCents).toBe(sum(schedule.installments, (i) => i.interestCents))
    })

    it('never takes longer or costs more interest than without the extra', () => {
      const withoutExtra = build({ ...scenario, extraMonthlyCents: 0 })

      expect(schedule.months).toBeLessThanOrEqual(scenario.months)
      expect(schedule.totalInterestCents).toBeLessThanOrEqual(withoutExtra.totalInterestCents)
    })
  })

  it.each(loans)('gives the same result with a zero extra as without one (%o)', (loan) => {
    expect(build({ ...loan, extraMonthlyCents: 0 })).toEqual(build(loan))
  })

  it.each(scenarios.filter((s) => s.monthlyRate === 0))(
    `charges no interest at rate zero (${scenarioName})`,
    (scenario) => {
      expect(build(scenario).totalInterestCents).toBe(0)
    },
  )
})

describe('Price invariants', () => {
  it.each(scenarios)(`keeps every payment but the last one equal (${scenarioName})`, (scenario) => {
    const beforeLast = buildPriceSchedule(scenario).installments.slice(0, -1)

    const distinctPayments = new Set(beforeLast.map((i) => i.paymentCents))
    expect(distinctPayments.size).toBeLessThanOrEqual(1)
  })
})

describe('SAC invariants', () => {
  it.each(scenarios)(
    `keeps the amortization constant until the last month (${scenarioName})`,
    (scenario) => {
      const beforeLast = buildSacSchedule(scenario).installments.slice(0, -1)

      const constantCents = Math.floor(scenario.principalCents / scenario.months)
      expect(beforeLast.every((i) => i.amortizationCents === constantCents)).toBe(true)
    },
  )

  it.each(scenarios)(
    `never raises the payment before the last month (${scenarioName})`,
    (scenario) => {
      const payments = buildSacSchedule(scenario)
        .installments.slice(0, -1)
        .map((i) => i.paymentCents)

      expect(payments).toEqual([...payments].sort((a, b) => b - a))
    },
  )
})

describe('Price against SAC', () => {
  it.each(loans.filter((loan) => loan.monthlyRate > 0 && loan.months > 1))(
    'charges less interest on SAC without extra amortization (%o)',
    (loan) => {
      expect(buildSacSchedule(loan).totalInterestCents).toBeLessThan(
        buildPriceSchedule(loan).totalInterestCents,
      )
    },
  )

  // Por isso o invariante acima não vale com extra: a Price mantém a parcela, então o juro que
  // o extra economiza vira mais amortização, e a dívida pode acabar custando menos que no SAC.
  it('can charge less interest on Price than on SAC with a large monthly extra', () => {
    const loan = { ...realisticLoan, extraMonthlyCents: 300_000 }

    expect(buildPriceSchedule(loan).totalInterestCents).toBeLessThan(
      buildSacSchedule(loan).totalInterestCents,
    )
  })
})
