import { toCents } from './money'

// Reais com ponto decimal e até duas casas. O `Number` sozinho aceitaria "", "3e5" e "0x10".
const REAIS_PATTERN = /^\d+(\.\d{1,2})?$/

/** O texto de um parâmetro da URL. Ausente ou repetido (que chega como lista) vira texto vazio. */
export function readText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** Lê reais escritos na URL ("1500.5") e devolve centavos, ou `NaN` se o texto não for um valor. */
export function readCents(value: unknown): number {
  const text = readText(value)

  return REAIS_PATTERN.test(text) ? toCents(Number(text)) : NaN
}
