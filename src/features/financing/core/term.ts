/** Lê um prazo digitado: só um número inteiro de meses. Os limites são conferidos na validação. */
export function parseTerm(text: string): number | null {
  const trimmed = text.trim()

  return /^\d+$/.test(trimmed) ? Number(trimmed) : null
}

const count = (value: number, singular: string, plural: string) =>
  `${value} ${value === 1 ? singular : plural}`

/** Uma quantidade de meses, sem converter para anos: 1 → "1 mês", 167 → "167 meses". */
export function formatMonths(months: number): string {
  return count(months, 'mês', 'meses')
}

/**
 * O prazo em anos e meses: 18 → "1 ano e 6 meses". Abaixo de um ano não há o que converter, então
 * não devolve nada.
 */
export function formatTermInYears(months: number): string | undefined {
  if (!Number.isInteger(months) || months < 12) return undefined

  const years = count(Math.floor(months / 12), 'ano', 'anos')
  const rest = months % 12

  return rest === 0 ? years : `${years} e ${formatMonths(rest)}`
}

/** Um prazo qualquer por extenso: em anos a partir de 12 meses, e em meses antes disso. */
export function formatTerm(months: number): string {
  return formatTermInYears(months) ?? formatMonths(months)
}
