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

// Aceita vírgula ou ponto nos decimais: uma taxa não tem separador de milhar para confundir.
const PERCENT_PATTERN = /^(\d+([.,]\d*)?|[.,]\d+)\s*%?$/

/** Lê uma porcentagem digitada ("10,5" → 0,105). `null` se o texto não for uma. */
export function parsePercent(text: string): number | null {
  const match = PERCENT_PATTERN.exec(text.trim())
  if (!match) return null

  return Number(match[1]!.replace(',', '.')) / 100
}

/**
 * Escreve uma taxa decimal como porcentagem em pt-BR, sem o símbolo (0,105 → "10,5"). Sem separador
 * de milhar, para o texto poder ser lido de volta pela `parsePercent`.
 */
export function formatPercent(rate: number, maxDecimals: number): string {
  return (rate * 100).toLocaleString('pt-BR', {
    maximumFractionDigits: maxDecimals,
    useGrouping: false,
  })
}
