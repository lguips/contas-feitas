const MONTHS_PER_YEAR = 12

export function assertValidRate(rate: number): void {
  if (!Number.isFinite(rate) || rate < 0) {
    throw new RangeError(`Rate must be a finite number, zero or higher. Received ${rate}.`)
  }
}

/**
 * Taxa mensal equivalente a uma taxa anual efetiva, por juros compostos: (1 + a)^(1/12) − 1.
 * Entrada e saída em decimal (0,105 = 10,5%), sem arredondar: o arredondamento é só do dinheiro.
 */
export function yearlyToMonthly(yearlyRate: number): number {
  assertValidRate(yearlyRate)

  return (1 + yearlyRate) ** (1 / MONTHS_PER_YEAR) - 1
}

/** Taxa anual efetiva equivalente a uma taxa mensal: (1 + m)^12 − 1, em decimal. */
export function monthlyToYearly(monthlyRate: number): number {
  assertValidRate(monthlyRate)

  return (1 + monthlyRate) ** MONTHS_PER_YEAR - 1
}
