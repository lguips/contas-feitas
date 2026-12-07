import { computed, ref, watch } from 'vue'
import { useQuerySync } from '@/shared/composables/useQuerySync'
import { buildExtraEffect } from '../core/extra'
import { buildPriceSchedule } from '../core/price'
import { yearlyToMonthly } from '../core/rates'
import { buildSacSchedule } from '../core/sac'
import type { LoanInput, SimulationInput } from '../core/types'
import { parseSimulation, serializeSimulation } from '../core/url-state'
import { validateSimulation, type ValidationResult } from '../core/validation'

/** Só para entrada já validada: a conversão de taxa recusa campo vazio ou negativo. */
function toLoan({ rate, rateUnit, ...loan }: SimulationInput): LoanInput {
  return { ...loan, monthlyRate: rateUnit === 'yearly' ? yearlyToMonthly(rate) : rate }
}

/**
 * O estado do formulário e o resultado dele. Os campos aceitam qualquer coisa que a pessoa digite;
 * as tabelas só mudam quando o formulário inteiro está válido, e até lá continuam mostrando a
 * última simulação válida. É ela que vai para a URL, e é da URL que o formulário nasce.
 */
export function useSimulation() {
  const lastValidInput = useQuerySync(parseSimulation, serializeSimulation)
  const initial = lastValidInput.value

  const principalCents = ref(initial.principalCents)
  const rate = ref(initial.rate)
  const rateUnit = ref(initial.rateUnit)
  const months = ref(initial.months)
  const extraMonthlyCents = ref(initial.extraMonthlyCents)

  const input = computed<SimulationInput>(() => ({
    principalCents: principalCents.value,
    rate: rate.value,
    rateUnit: rateUnit.value,
    months: months.value,
    extraMonthlyCents: extraMonthlyCents.value,
  }))

  const validation = computed<ValidationResult>(() => validateSimulation(input.value))
  const errors = computed(() => (validation.value.ok ? {} : validation.value.errors))

  // Um `watch`, e não um `computed` que lembra o valor anterior: o `computed` só roda quando alguém
  // lê, então "a última válida" dependeria de a tela ter lido o resultado a tempo.
  watch(input, (current) => {
    if (validation.value.ok) lastValidInput.value = current
  })

  const lastValidLoan = computed(() => toLoan(lastValidInput.value))

  const price = computed(() => buildPriceSchedule(lastValidLoan.value))
  const sac = computed(() => buildSacSchedule(lastValidLoan.value))
  // Também sobre a última válida: o painel nunca fala de um extra que as tabelas não aplicaram.
  const extraEffect = computed(() => buildExtraEffect(lastValidLoan.value))

  // E o link para compartilhar: reproduz o que está nas tabelas, mesmo antes de a URL ser gravada.
  const shareQuery = computed(() => serializeSimulation(lastValidInput.value))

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
    shareQuery,
  }
}
