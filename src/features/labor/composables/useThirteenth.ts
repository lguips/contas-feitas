import { computed, ref, shallowRef, watch } from 'vue'
import { useQuerySync } from '@/shared/composables/useQuerySync'
import type { PlainDate } from '@/shared/core/dates'
import { thirteenthSummary } from '../core/thirteenth-summary'
import { parseThirteenth, serializeThirteenth } from '../core/url-state'
import {
  MAX_YEAR,
  MIN_YEAR,
  validateThirteenth,
  type ThirteenthField,
  type ThirteenthState,
  type ValidationResult,
} from '../core/validation'
import { useWorkerProfileStore } from '../stores/workerProfile'
import { currentDate } from './currentDate'

/**
 * O formulário do 13º e o resultado dele. Como nas férias, o resultado mostra o último formulário
 * válido, que é o que vai para a URL, e o salário e os dependentes vêm do perfil compartilhado.
 */
export function useThirteenth() {
  const store = useWorkerProfileStore()
  const today = currentDate()
  const lastValid = useQuerySync(
    (query) => parseThirteenth(query, today, store.profile),
    serializeThirteenth,
  )
  const initial = lastValid.value

  const year = ref(initial.year)
  const salaryCents = ref(initial.salaryCents)
  const averageExtrasCents = ref(initial.averageExtrasCents)
  const dependents = ref(initial.dependents)
  const admission = shallowRef<PlainDate | null>(initial.hiredOn)
  const monthsLostToAbsences = shallowRef(initial.monthsLostToAbsences)
  const firstPaidWithVacation = ref(initial.firstPaidWithVacation)

  // Este ano e o próximo, mais o do link quando for outro.
  const currentYear = Math.min(Math.max(today.year, MIN_YEAR), MAX_YEAR)
  const years = [
    ...new Set([initial.year, currentYear, Math.min(currentYear + 1, MAX_YEAR)]),
  ].sort()

  // "Entrei neste ano" vale para o ano em que foi marcado: em outro, a pessoa já estava na empresa.
  const hireYear = ref(initial.hiredOn ? initial.year : null)
  const isNewHire = computed({
    get: () => hireYear.value === year.value,
    set: (value: boolean) => {
      hireYear.value = value ? year.value : null
      if (value && admission.value?.year !== year.value) admission.value = null
    },
  })

  const input = computed<ThirteenthState>(() => ({
    year: year.value,
    salaryCents: salaryCents.value,
    averageExtrasCents: averageExtrasCents.value,
    dependents: dependents.value,
    hiredOn: isNewHire.value ? admission.value : null,
    monthsLostToAbsences: monthsLostToAbsences.value,
    firstPaidWithVacation: firstPaidWithVacation.value,
  }))

  const validation = computed<ValidationResult<ThirteenthField>>(() =>
    validateThirteenth(input.value),
  )
  const errors = computed(() => (validation.value.ok ? {} : validation.value.errors))

  watch(input, (current) => {
    if (validation.value.ok) lastValid.value = current
  })

  // A store recusa campo por campo o que for inválido.
  watch(
    input,
    ({ salaryCents, averageExtrasCents, dependents }) =>
      store.update({ salaryCents, averageExtrasCents, dependents }),
    { immediate: true },
  )

  const summary = computed(() => thirteenthSummary(lastValid.value))
  /** O ano de que o resultado fala. */
  const resultYear = computed(() => lastValid.value.year)
  const shareQuery = computed(() => serializeThirteenth(lastValid.value))

  return {
    years,
    year,
    salaryCents,
    averageExtrasCents,
    dependents,
    isNewHire,
    admission,
    monthsLostToAbsences,
    firstPaidWithVacation,
    errors,
    summary,
    resultYear,
    shareQuery,
  }
}
