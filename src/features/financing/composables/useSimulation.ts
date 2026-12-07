import { computed, ref, shallowRef, watch } from 'vue'
import { DEFAULT_SIMULATION } from '../core/defaults'
import { buildExtraEffect } from '../core/extra'
import { buildPriceSchedule } from '../core/price'
import { yearlyToMonthly } from '../core/rates'
import { buildSacSchedule } from '../core/sac'
import type { LoanInput, RateUnit, SimulationInput } from '../core/types'
import { validateSimulation, type ValidationResult } from '../core/validation'

/** Só para entrada já validada: a conversão de taxa recusa campo vazio ou negativo. */
function toLoan({ rate, rateUnit, ...loan }: SimulationInput): LoanInput {
  return { ...loan, monthlyRate: rateUnit === 'yearly' ? yearlyToMonthly(rate) : rate }
}

/**
 * O estado do formulário e o resultado dele. Os campos aceitam qualquer coisa que a pessoa digite;
 * as tabelas só mudam quando o formulário inteiro está válido, e até lá continuam mostrando a
 * última simulação válida.
 */
export function useSimulation() {
  const principalCents = ref(DEFAULT_SIMULATION.principalCents)
  const rate = ref(DEFAULT_SIMULATION.rate)
  const rateUnit = ref<RateUnit>(DEFAULT_SIMULATION.rateUnit)
  const months = ref(DEFAULT_SIMULATION.months)
  const extraMonthlyCents = ref(DEFAULT_SIMULATION.extraMonthlyCents)

  const input = computed<SimulationInput>(() => ({
    principalCents: principalCents.value,
    rate: rate.value,
    rateUnit: rateUnit.value,
    months: months.value,
    extraMonthlyCents: extraMonthlyCents.value,
  }))

  const validation = computed<ValidationResult>(() => validateSimulation(input.value))
  const errors = computed(() => (validation.value.ok ? {} : validation.value.errors))

  const lastValidLoan = shallowRef(toLoan(DEFAULT_SIMULATION))

  // Um `watch`, e não um `computed` que lembra o valor anterior: o `computed` só roda quando alguém
  // lê, então "a última válida" dependeria de a tela ter lido o resultado a tempo.
  watch(input, (current) => {
    if (validation.value.ok) lastValidLoan.value = toLoan(current)
  })

  const price = computed(() => buildPriceSchedule(lastValidLoan.value))
  const sac = computed(() => buildSacSchedule(lastValidLoan.value))
  // Também sobre a última válida: o painel nunca fala de um extra que as tabelas não aplicaram.
  const extraEffect = computed(() => buildExtraEffect(lastValidLoan.value))

  return {
    principalCents,
    rate,
    rateUnit,
    months,
    extraMonthlyCents,
    errors,
    price,
    sac,
    extraEffect,
  }
}
