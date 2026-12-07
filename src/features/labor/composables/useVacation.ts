import { computed, ref, shallowRef, watch } from 'vue'
import { useQuerySync } from '@/shared/composables/useQuerySync'
import type { PlainDate, Weekday } from '@/shared/core/dates'
import { parseVacation, serializeVacation } from '../core/url-state'
import { vacationMarks } from '../core/vacation-calendar'
import { canAdvanceThirteenth } from '../core/vacation-pay'
import { startRestriction, type WorkWeek } from '../core/vacation-rules'
import { startMessage, vacationSummary } from '../core/vacation-summary'
import {
  FULL_VACATION_DAYS,
  SOLD_DAYS,
  validateVacation,
  type ValidationResult,
  type VacationField,
  type VacationState,
} from '../core/validation'
import { useWorkerProfileStore } from '../stores/workerProfile'

function currentDate(): PlainDate {
  const now = new Date()

  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() }
}

/**
 * O formulário de férias e o resultado dele. Como no financiamento, o resultado mostra o último
 * formulário válido, que é o que vai para a URL. O salário, os dependentes e as folgas começam do
 * perfil compartilhado e voltam para ele.
 */
export function useVacation() {
  const store = useWorkerProfileStore()
  const lastValid = useQuerySync(
    (query) => parseVacation(query, currentDate(), store.profile),
    serializeVacation,
  )
  const initial = lastValid.value

  const salaryCents = ref(initial.salaryCents)
  const averageExtrasCents = ref(initial.averageExtrasCents)
  const dependents = ref(initial.dependents)
  const paidRestDays = shallowRef<readonly Weekday[]>(initial.workWeek.paidRestDays)
  const chosenDaysOff = shallowRef<readonly Weekday[]>(initial.workWeek.otherDaysOff)
  const days = ref(initial.days)
  const soldDays = ref(initial.soldDays)
  const advanceThirteenth = ref(initial.advanceThirteenth)
  const start = shallowRef(initial.start)
  /** O último dia tocado no calendário, que nem sempre serve de início. */
  const picked = shallowRef(initial.start)

  // Um dia não é repouso e folga ao mesmo tempo. A folga escolhida continua guardada, e volta se o
  // repouso mudar de novo.
  const otherDaysOff = computed({
    get: () => chosenDaysOff.value.filter((day) => !paidRestDays.value.includes(day)),
    set: (value: readonly Weekday[]) => (chosenDaysOff.value = [...value].sort()),
  })
  const workWeek = computed<WorkWeek>(() => ({
    paidRestDays: paidRestDays.value,
    otherDaysOff: otherDaysOff.value,
  }))

  // Quem ia descansar tudo continua descansando tudo o que sobrou.
  const sellsDays = computed({
    get: () => soldDays.value > 0,
    set: (sells: boolean) => {
      const before = FULL_VACATION_DAYS - soldDays.value
      soldDays.value = sells ? SOLD_DAYS : 0
      if (days.value === before) days.value = FULL_VACATION_DAYS - soldDays.value
    },
  })

  const input = computed<VacationState>(() => ({
    salaryCents: salaryCents.value,
    averageExtrasCents: averageExtrasCents.value,
    dependents: dependents.value,
    workWeek: workWeek.value,
    start: start.value,
    days: days.value,
    soldDays: soldDays.value,
    advanceThirteenth: advanceThirteenth.value,
  }))

  const validation = computed<ValidationResult<VacationField>>(() => validateVacation(input.value))
  const errors = computed(() => (validation.value.ok ? {} : validation.value.errors))

  watch(input, (current) => {
    if (validation.value.ok) lastValid.value = current
  })

  // A store recusa campo por campo o que for inválido, então o formulário vai como está.
  watch(
    input,
    ({ salaryCents, averageExtrasCents, dependents, workWeek }) =>
      store.update({ salaryCents, averageExtrasCents, dependents, workWeek }),
    { immediate: true },
  )

  const summary = computed(() => vacationSummary(lastValid.value))

  // Com a semana recusada, o calendário continua com a última que valeu.
  const calendarWorkWeek = computed(() =>
    errors.value.workWeek ? lastValid.value.workWeek : workWeek.value,
  )
  const markFor = computed(() =>
    vacationMarks(lastValid.value, summary.value.dates, calendarWorkWeek.value),
  )
  const message = computed(() => startMessage(picked.value, start.value, calendarWorkWeek.value))

  /** Todo toque é respondido; só um dia permitido vira o início. */
  function pick(date: PlainDate) {
    picked.value = date

    if (!startRestriction(date, calendarWorkWeek.value)) start.value = date
  }

  const canAdvance = computed(() => canAdvanceThirteenth(start.value))
  const shareQuery = computed(() => serializeVacation(lastValid.value))
  /** As férias de que o resultado fala. */
  const period = computed(() => {
    const { start, days, soldDays } = lastValid.value

    return { start, days, soldDays }
  })

  return {
    salaryCents,
    averageExtrasCents,
    dependents,
    paidRestDays,
    otherDaysOff,
    days,
    sellsDays,
    advanceThirteenth,
    start,
    picked,
    pick,
    errors,
    canAdvance,
    period,
    summary,
    markFor,
    message,
    shareQuery,
  }
}
