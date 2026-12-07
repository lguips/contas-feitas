import { describe, expect, it } from 'vitest'
import { buildExtraEffect } from './extra'
import type { LoanInput } from './types'

const loan: LoanInput = { principalCents: 100_000, monthlyRate: 0.01, months: 3 }

describe('buildExtraEffect', () => {
  it('compares each system with the same loan without the extra', () => {
    // Com R$ 200 de extra as duas tabelas quitam no 2º mês: juros de 14,70 (Price) e 14,67 (SAC),
    // contra 20,07 e 20,00 sem o extra.
    const effect = buildExtraEffect({ ...loan, extraMonthlyCents: 20_000 })

    expect(effect).toEqual({
      extraMonthlyCents: 20_000,
      price: { interestCents: 537, months: 1, payoffMonths: 2 },
      sac: { interestCents: 533, months: 1, payoffMonths: 2 },
    })
  })

  it.each([undefined, 0])('has nothing to compare when the extra is %s', (extraMonthlyCents) => {
    expect(buildExtraEffect({ ...loan, extraMonthlyCents })).toBeNull()
  })

  it('shortens an interest-free loan without saving interest', () => {
    const effect = buildExtraEffect({
      principalCents: 120_000,
      monthlyRate: 0,
      months: 12,
      extraMonthlyCents: 10_000,
    })

    expect(effect?.price).toEqual({ interestCents: 0, months: 6, payoffMonths: 6 })
    expect(effect?.sac).toEqual({ interestCents: 0, months: 6, payoffMonths: 6 })
  })

  it('saves nothing on a one-month loan', () => {
    const effect = buildExtraEffect({ ...loan, months: 1, extraMonthlyCents: 20_000 })

    expect(effect?.price).toEqual({ interestCents: 0, months: 0, payoffMonths: 1 })
    expect(effect?.sac).toEqual({ interestCents: 0, months: 0, payoffMonths: 1 })
  })
})
