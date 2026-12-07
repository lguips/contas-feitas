import type { Schedule } from './types'

export interface BalanceOverTime {
  /** Quanto se deve antes da 1ª parcela. */
  principalCents: number
  /** Do mês 0 até o fim da tabela mais longa. */
  priceCents: number[]
  sacCents: number[]
  /** O mês em que a última das duas dívidas acaba. */
  months: number
}

/**
 * O saldo mês a mês das duas tabelas, no mesmo eixo, para o gráfico. A que acaba antes continua
 * com saldo zero até o fim da outra.
 */
export function buildBalanceOverTime({
  price,
  sac,
}: {
  price: Schedule
  sac: Schedule
}): BalanceOverTime {
  const first = price.installments[0]
  // As duas tabelas partem do mesmo valor: o 1º saldo mais o que o 1º mês abateu.
  const principalCents = first ? first.balanceCents + first.amortizationCents + first.extraCents : 0
  const months = Math.max(price.months, sac.months)

  const balances = ({ installments }: Schedule) => [
    principalCents,
    ...Array.from({ length: months }, (_, index) => installments[index]?.balanceCents ?? 0),
  ]

  return { principalCents, priceCents: balances(price), sacCents: balances(sac), months }
}

export interface TermAxis {
  unit: 'months' | 'years'
  /** De quantos em quantos meses o eixo é marcado. */
  stepMonths: number
}

/** As marcas do eixo do tempo: poucas e redondas, em meses até 2 anos e em anos depois. */
export function termAxis(months: number): TermAxis {
  if (months <= 24) return { unit: 'months', stepMonths: months <= 8 ? 1 : 3 }

  // Com o prazo máximo (35 anos), de 5 em 5 anos dão 7 intervalos.
  const stepMonths = [12, 24].find((step) => months / step <= 7) ?? 60

  return { unit: 'years', stepMonths }
}
