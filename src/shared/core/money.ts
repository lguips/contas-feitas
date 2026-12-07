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
