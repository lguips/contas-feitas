import { computed, ref, watch } from 'vue'
import { useQuerySync } from '@/shared/composables/useQuerySync'
import { netSalarySummary } from '../core/net-salary-summary'
import { parseNetSalary, serializeNetSalary } from '../core/url-state'
import {
  validateNetSalary,
  type NetSalaryField,
  type NetSalaryState,
  type ValidationResult,
} from '../core/validation'
import { useWorkerProfileStore } from '../stores/workerProfile'
import { currentDate } from './currentDate'

/**
 * O formulário do salário líquido e o resultado dele. O resultado mostra o último formulário válido,
 * que é o que vai para a URL; o salário, os adicionais e os dependentes vêm do perfil compartilhado.
 */
export function useNetSalary() {
  const store = useWorkerProfileStore()
  const today = currentDate()
  const lastValid = useQuerySync(
    (query) => parseNetSalary(query, today, store.profile),
    serializeNetSalary,
  )
  const initial = lastValid.value

  const mode = ref(initial.mode)
  const salaryCents = ref(initial.salaryCents)
  const targetNetCents = ref(initial.targetNetCents)
  const averageExtrasCents = ref(initial.averageExtrasCents)
  const dependents = ref(initial.dependents)
  const transitCostCents = ref(initial.transitCostCents)
  const alimonyCents = ref(initial.alimonyCents)
  const otherDeductionsCents = ref(initial.otherDeductionsCents)

  const input = computed<NetSalaryState>(() => ({
    mode: mode.value,
    year: initial.year,
    salaryCents: salaryCents.value,
    targetNetCents: targetNetCents.value,
    averageExtrasCents: averageExtrasCents.value,
    dependents: dependents.value,
    transitCostCents: transitCostCents.value,
    alimonyCents: alimonyCents.value,
    otherDeductionsCents: otherDeductionsCents.value,
  }))

  const validation = computed<ValidationResult<NetSalaryField>>(() =>
    validateNetSalary(input.value),
  )
  const errors = computed(() => (validation.value.ok ? {} : validation.value.errors))

  watch(input, (current) => {
    if (validation.value.ok) lastValid.value = current
  })

  // A store recusa campo por campo o que for inválido. O salário encontrado no modo inverso não vai
  // para ela: é uma proposta, não o que a pessoa ganha.
  watch(
    input,
    ({ salaryCents, averageExtrasCents, dependents }) =>
      store.update({ salaryCents, averageExtrasCents, dependents }),
    { immediate: true },
  )

  const summary = computed(() => netSalarySummary(lastValid.value))
  const shareQuery = computed(() => serializeNetSalary(lastValid.value))

  return {
    mode,
    salaryCents,
    targetNetCents,
    averageExtrasCents,
    dependents,
    transitCostCents,
    alimonyCents,
    otherDeductionsCents,
    errors,
    summary,
    shareQuery,
  }
}
