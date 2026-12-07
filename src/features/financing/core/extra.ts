import { calculateExtraSavings, type ExtraSavings } from './compare'
import { buildPriceSchedule } from './price'
import { buildSacSchedule } from './sac'
import type { LoanInput, Schedule } from './types'

export interface SystemExtraEffect extends ExtraSavings {
  /** Em quantos meses a dívida acaba pagando o extra. */
  payoffMonths: number
}

export interface ExtraEffect {
  extraMonthlyCents: number
  price: SystemExtraEffect
  sac: SystemExtraEffect
}

/**
 * O que a amortização extra muda em cada sistema, comparando o empréstimo com ele mesmo sem o
 * extra. Sem extra não há o que comparar, e o resultado é `null`.
 */
export function buildExtraEffect(loan: LoanInput): ExtraEffect | null {
  const { extraMonthlyCents = 0 } = loan
  if (extraMonthlyCents === 0) return null

  const effectOn = (build: (input: LoanInput) => Schedule): SystemExtraEffect => {
    const withExtra = build(loan)
    const withoutExtra = build({ ...loan, extraMonthlyCents: 0 })

    return { ...calculateExtraSavings({ withoutExtra, withExtra }), payoffMonths: withExtra.months }
  }

  return { extraMonthlyCents, price: effectOn(buildPriceSchedule), sac: effectOn(buildSacSchedule) }
}
