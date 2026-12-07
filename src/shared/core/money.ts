/**
 * Arredondamento comercial para inteiro: o meio se afasta do zero (2,5 → 3 e -2,5 → -3).
 * O empurrão de `Number.EPSILON`, proporcional ao valor, recupera o meio que o float perde
 * (1,005 * 100 = 100,49999999999999).
 */
export function roundHalfUp(value: number): number {
  const magnitude = Math.abs(value)
  const rounded = Math.round(magnitude + magnitude * Number.EPSILON)

  // Sem este teste, -0,2 viraria -0.
  return value < 0 && rounded !== 0 ? -rounded : rounded
}

/** Converte um valor em reais para centavos inteiros. */
export function toCents(reais: number): number {
  return roundHalfUp(reais * 100)
}

const brlFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** Formata centavos como reais: 30000050 → "R$ 300.000,50" (com espaço não separável). */
export function formatBRL(cents: number): string {
  return brlFormatter.format(cents / 100)
}

const amountFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Reais sem o "R$", para colunas de tabela: 30000050 → "300.000,50". */
export function formatAmount(cents: number): string {
  return amountFormatter.format(cents / 100)
}

const compactFormatter = new Intl.NumberFormat('pt-BR', { notation: 'compact' })

/** Reais abreviados, sem "R$", para eixo de gráfico: 30000000 → "300 mil". */
export function formatCompactReais(cents: number): string {
  return compactFormatter.format(cents / 100)
}

// "R$" opcional, reais com ou sem ponto de milhar e até duas casas depois da vírgula.
const BRL_PATTERN = /^(?:R\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/

/**
 * Lê um valor escrito no padrão brasileiro e devolve centavos, ou `null` se o texto não for um
 * valor. O ponto só vale como separador de milhar: "1.5" é recusado em vez de virar 15 ou 1,50.
 * Não aceita negativo, porque nenhum campo do app pede um.
 */
export function parseBRL(text: string): number | null {
  const match = BRL_PATTERN.exec(text.trim())

  if (!match) return null

  const [, reais = '', decimals = ''] = match
  // Reais e centavos são lidos como inteiros, sem passar por float.
  const cents = Number(reais.replace(/\./g, '')) * 100 + Number(decimals.padEnd(2, '0'))

  return Number.isSafeInteger(cents) ? cents : null
}
