import type { SimulationInput } from './types'

/** A simulação que a página abre mostrando: o caso realista dos testes. Precisa ser válida. */
export const DEFAULT_SIMULATION: Readonly<SimulationInput> = {
  principalCents: 30_000_000,
  rate: 0.105,
  rateUnit: 'yearly',
  months: 360,
  extraMonthlyCents: 0,
}
