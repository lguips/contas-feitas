/**
 * A conta inversa do salário líquido: quanto pedir de salário para receber um valor.
 *
 * O líquido não é crescente em relação ao salário, então uma busca binária sozinha erra. INSS, IR e
 * vale-transporte são arredondados cada um por si, o que derruba 1 ou 2 centavos em vários pontos,
 * e o IR de até R$ 10,00 não é retido: quando passa disso, o líquido cai R$ 10,01 de uma vez.
 * Duas coisas continuam valendo: a queda acumulada não passa de R$ 10,01, e 1 centavo a mais de
 * salário nunca rende mais de 1 centavo de líquido.
 */
import { netSalary, type NetSalary, type NetSalaryInput } from './net-salary'

// Precisa ser maior que a queda máxima do líquido, de R$ 10,01.
const SEARCH_MARGIN_CENTS = 1_100
const FIRST_GUESS_CENTS = 100_000

export interface GrossFromNet {
  /** O salário básico procurado; o bruto, com os adicionais, está em `salary.grossCents`. */
  readonly salaryCents: number
  /** A conta completa desse salário. */
  readonly salary: NetSalary
}

/**
 * O menor salário cujo líquido é o alvo, com os adicionais e os descontos informados.
 *
 * A busca binária para no primeiro ponto a menos de R$ 11,00 do alvo, antes do qual nenhum salário
 * chega nele, e dali avança centavo a centavo. Como o líquido não pula centavos para cima, o
 * primeiro que alcança o alvo dá o valor exato. A exceção é quando os adicionais sozinhos já pagam
 * mais que o alvo: a resposta é o salário zero, com o líquido acima do pedido.
 */
export function grossFromNet(
  targetNetCents: number,
  input: Omit<NetSalaryInput, 'salaryCents'>,
): GrossFromNet {
  if (!Number.isInteger(targetNetCents) || targetNetCents < 0) {
    throw new RangeError(`targetNetCents must be a non-negative integer, got ${targetNetCents}`)
  }

  const netOf = (salaryCents: number) => netSalary({ ...input, salaryCents }).netCents

  let salaryCents = firstSalaryReaching(targetNetCents - SEARCH_MARGIN_CENTS, netOf)
  while (netOf(salaryCents) < targetNetCents) salaryCents += 1

  return { salaryCents, salary: netSalary({ ...input, salaryCents }) }
}

// Devolve um salário que alcança o líquido e cujo vizinho de baixo não alcança.
function firstSalaryReaching(netCents: number, netOf: (salaryCents: number) => number): number {
  if (netOf(0) >= netCents) return 0

  let below = 0
  let reaching = FIRST_GUESS_CENTS
  while (netOf(reaching) < netCents) {
    below = reaching
    reaching *= 2
  }

  while (reaching - below > 1) {
    const middle = Math.floor((below + reaching) / 2)
    if (netOf(middle) >= netCents) reaching = middle
    else below = middle
  }

  return reaching
}
