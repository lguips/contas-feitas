import type { Schedule } from './types'

export interface YearlyTotals {
  /** Ano do contrato, a partir de 1. Não é o ano do calendário. */
  year: number
  interestCents: number
  /** Sem o extra, como em cada parcela. */
  amortizationCents: number
  extraCents: number
}

const MONTHS_PER_YEAR = 12

/**
 * Soma as parcelas por ano do contrato (meses 1 a 12 são o ano 1), para o gráfico de prazos longos.
 * O último ano pode ter menos de 12 meses.
 */
export function aggregateByYear({ installments }: Schedule): YearlyTotals[] {
  const years: YearlyTotals[] = []

  for (const installment of installments) {
    const year = Math.ceil(installment.month / MONTHS_PER_YEAR)
    let totals = years[years.length - 1]

    if (totals?.year !== year) {
      totals = { year, interestCents: 0, amortizationCents: 0, extraCents: 0 }
      years.push(totals)
    }

    totals.interestCents += installment.interestCents
    totals.amortizationCents += installment.amortizationCents
    totals.extraCents += installment.extraCents
  }

  return years
}

export interface SplitPeriod {
  /** Mês ou ano do contrato, a partir de 1. */
  period: number
  interestCents: number
  /** Tudo o que abateu a dívida: a amortização da parcela mais o extra. */
  repaidCents: number
}

export interface InterestSplit {
  unit: 'month' | 'year'
  periods: SplitPeriod[]
}

/** Até este prazo o gráfico ainda cabe com uma barra por mês. */
const LAST_MONTHLY_TERM = 60

/**
 * Quanto de cada período foi juros e quanto abateu a dívida: mês a mês, ou ano a ano quando
 * `months` passa de 60. O prazo vem de fora para que Price e SAC usem sempre a mesma unidade.
 */
export function buildInterestSplit(schedule: Schedule, months: number): InterestSplit {
  const byYear = months > LAST_MONTHLY_TERM
  const totals = byYear
    ? aggregateByYear(schedule).map(({ year, ...sums }) => ({ period: year, ...sums }))
    : schedule.installments.map(({ month, ...sums }) => ({ period: month, ...sums }))

  return {
    unit: byYear ? 'year' : 'month',
    periods: totals.map(({ period, interestCents, amortizationCents, extraCents }) => ({
      period,
      interestCents,
      repaidCents: amortizationCents + extraCents,
    })),
  }
}
