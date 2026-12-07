import { describe, expect, it } from 'vitest'
import { buildPriceSchedule } from './price'
import { yearlyToMonthly } from './rates'
import { buildSacSchedule } from './sac'

// O caso realista da seção 4 do PLANO.md: R$ 300.000,00, 10,5% a.a. e 360 meses.
// A parcela Price foi conferida na Calculadora do Cidadão (Banco Central) em 07/12/2026.
const loan = {
  principalCents: 30_000_000,
  monthlyRate: yearlyToMonthly(0.105),
  months: 360,
}

describe('real-world reference case', () => {
  it('converts 10.5% a year into 0.835516% a month', () => {
    expect(loan.monthlyRate).toBeCloseTo(0.00835516, 8)
  })

  it('matches the Price payment and total interest', () => {
    const schedule = buildPriceSchedule(loan)

    const payments = schedule.installments.map((i) => i.paymentCents)
    expect(schedule.months).toBe(360)
    expect(new Set(payments.slice(0, -1))).toEqual(new Set([263_852]))
    // A última leva o arredondamento acumulado: R$ 3,86 a mais.
    expect(payments[payments.length - 1]).toBe(264_238)
    expect(schedule.totalInterestCents).toBe(64_987_106)
  })

  // A calculadora do Banco Central recebe a taxa mensal já arredondada em 6 casas.
  it('gives the same Price payment with the rate typed into the central bank calculator', () => {
    const schedule = buildPriceSchedule({ ...loan, monthlyRate: 0.00835516 })

    expect(schedule.installments[0]?.paymentCents).toBe(263_852)
  })

  it('matches the SAC first and last payments and total interest', () => {
    const schedule = buildSacSchedule(loan)

    expect(schedule.months).toBe(360)
    expect(schedule.installments[0]?.paymentCents).toBe(333_988)
    expect(schedule.installments[schedule.installments.length - 1]?.paymentCents).toBe(84_150)
    expect(schedule.totalInterestCents).toBe(45_243_349)
  })
})
