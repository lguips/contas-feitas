import { formatBRL } from '@/shared/core/money'
import { monthlyToYearly } from './rates'
import type { RateUnit, SimulationInput } from './types'

export type SimulationField = 'principalCents' | 'rate' | 'months' | 'extraMonthlyCents'

export type ValidationResult =
  { ok: true } | { ok: false; errors: Partial<Record<SimulationField, string>> }

const MIN_PRINCIPAL_CENTS = 100_000
const MAX_PRINCIPAL_CENTS = 10_000_000_000
const MAX_MONTHS = 420
const MAX_MONTHLY_RATE = 0.05

const MAX_RATE: Record<RateUnit, number> = {
  monthly: MAX_MONTHLY_RATE,
  yearly: monthlyToYearly(MAX_MONTHLY_RATE),
}

const RATE_PERIOD: Record<RateUnit, string> = { monthly: 'ao mês', yearly: 'ao ano' }

/** Corta em duas casas, sem arredondar para cima: o limite escrito precisa ser um valor aceito. */
function formatRateLimit(rate: number): string {
  const percent = Math.floor(rate * 10_000) / 100

  return `${percent.toLocaleString('pt-BR')}%`
}

function isIntegerBetween(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max
}

function principalError(principalCents: number): string | undefined {
  if (Number.isNaN(principalCents)) return 'Informe o valor financiado.'

  if (!isIntegerBetween(principalCents, MIN_PRINCIPAL_CENTS, MAX_PRINCIPAL_CENTS)) {
    return `O valor financiado precisa ficar entre ${formatBRL(MIN_PRINCIPAL_CENTS)} e ${formatBRL(MAX_PRINCIPAL_CENTS)}.`
  }
}

function rateError(rate: number, unit: RateUnit): string | undefined {
  if (Number.isNaN(rate)) return 'Informe a taxa de juros.'

  if (rate < 0 || rate > MAX_RATE[unit]) {
    return `A taxa precisa ficar entre 0% e ${formatRateLimit(MAX_RATE[unit])} ${RATE_PERIOD[unit]}.`
  }
}

function monthsError(months: number): string | undefined {
  if (Number.isNaN(months)) return 'Informe o prazo em meses.'

  if (!isIntegerBetween(months, 1, MAX_MONTHS)) {
    return `O prazo precisa ser um número inteiro de 1 a ${MAX_MONTHS} meses.`
  }
}

function extraError(extraMonthlyCents: number, maxCents: number): string | undefined {
  if (Number.isNaN(extraMonthlyCents)) return 'Informe a amortização extra, ou zero.'

  if (!isIntegerBetween(extraMonthlyCents, 0, maxCents)) {
    return `A amortização extra precisa ficar entre ${formatBRL(0)} e o valor financiado.`
  }
}

/**
 * Confere os limites de cada campo e devolve todas as mensagens de uma vez. O extra vai até o valor
 * financiado; se o próprio valor estiver errado, o extra não é comparado com ele.
 */
export function validateSimulation(input: SimulationInput): ValidationResult {
  const principal = principalError(input.principalCents)
  const messages: Record<SimulationField, string | undefined> = {
    principalCents: principal,
    rate: rateError(input.rate, input.rateUnit),
    months: monthsError(input.months),
    extraMonthlyCents: extraError(
      input.extraMonthlyCents,
      principal ? MAX_PRINCIPAL_CENTS : input.principalCents,
    ),
  }
  const errors = Object.fromEntries(Object.entries(messages).filter(([, message]) => message))

  return Object.keys(errors).length === 0 ? { ok: true } : { ok: false, errors }
}
