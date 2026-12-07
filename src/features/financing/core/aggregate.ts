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
