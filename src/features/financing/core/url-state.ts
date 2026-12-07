import { toCents } from '@/shared/core/money'
import { DEFAULT_SIMULATION } from './defaults'
import { parsePercent } from './rates'
import { parseTerm } from './term'
import type { RateUnit, SimulationInput } from './types'
import { validateSimulation } from './validation'

/** Os parâmetros da URL, em português porque aparecem para quem recebe o link. */
export type SimulationQuery = Record<'valor' | 'taxa' | 'unidade' | 'prazo' | 'extra', string>

const UNIT_PARAM: Record<RateUnit, string> = { yearly: 'aa', monthly: 'am' }

// Reais com ponto decimal e até duas casas. O `Number` sozinho aceitaria "", "3e5" e "0x10".
const REAIS_PATTERN = /^\d+(\.\d{1,2})?$/

function readText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function readCents(value: unknown): number {
  const text = readText(value)

  return REAIS_PATTERN.test(text) ? toCents(Number(text)) : NaN
}

/** Sem o parâmetro, vale a unidade padrão. Uma unidade desconhecida não é adivinhada. */
function readUnit(value: unknown): RateUnit | undefined {
  if (value === undefined) return DEFAULT_SIMULATION.rateUnit

  return (['yearly', 'monthly'] as const).find((unit) => UNIT_PARAM[unit] === value)
}

// Dez casas apagam o ruído do float (0,07 * 100 = 7,000000000000001) e nunca usam expoente.
function writePercent(rate: number): string {
  return (rate * 100).toLocaleString('en-US', { maximumFractionDigits: 10, useGrouping: false })
}

/** Escreve uma simulação válida na URL: reais com ponto decimal e taxa em porcentagem. */
export function serializeSimulation(input: Readonly<SimulationInput>): SimulationQuery {
  if (!validateSimulation(input).ok) {
    throw new RangeError('Only a valid simulation can be written to the URL.')
  }

  return {
    valor: String(input.principalCents / 100),
    taxa: writePercent(input.rate),
    unidade: UNIT_PARAM[input.rateUnit],
    prazo: String(input.months),
    extra: String(input.extraMonthlyCents / 100),
  }
}

/** Aplica a mudança só se a simulação continuar válida. */
function applyIfValid(
  simulation: SimulationInput,
  changes: Partial<SimulationInput>,
): SimulationInput {
  const changed = { ...simulation, ...changes }

  return validateSimulation(changed).ok ? changed : simulation
}

/**
 * Lê a simulação da URL, sem nunca falhar: parte da simulação padrão e aplica um parâmetro por vez,
 * só quando o resultado continua válido. Taxa e unidade entram juntas, porque um número sozinho não
 * diz se é ao ano ou ao mês, e o extra entra depois do valor, que é o limite dele.
 */
export function parseSimulation(query: Readonly<Record<string, unknown>>): SimulationInput {
  let simulation: SimulationInput = { ...DEFAULT_SIMULATION }

  simulation = applyIfValid(simulation, { principalCents: readCents(query.valor) })

  const rateUnit = readUnit(query.unidade)
  if (rateUnit) {
    const rate = parsePercent(readText(query.taxa)) ?? NaN
    simulation = applyIfValid(simulation, { rate, rateUnit })
  }

  simulation = applyIfValid(simulation, { months: parseTerm(readText(query.prazo)) ?? NaN })

  return applyIfValid(simulation, { extraMonthlyCents: readCents(query.extra) })
}
