import { computed, ref, shallowRef, watch } from 'vue'
import { useQuerySync } from '@/shared/composables/useQuerySync'
import { compareDates, type PlainDate } from '@/shared/core/dates'
import { plannerMarks } from '../core/planner-calendar'
import { emptyMessage, noticeNote, splitChoices, yearChoices } from '../core/planner-choices'
import {
  firstNoticedStart,
  parsePlanner,
  serializePlanner,
  vacationLinkQuery,
} from '../core/url-state'
import { suggestVacations } from '../core/vacation-planner'
import type { VacationPeriod } from '../core/vacation-rules'
import {
  holidaysOfPlan,
  MAX_YEAR,
  validatePlanner,
  type PlannerField,
  type PlannerState,
  type ValidationResult,
} from '../core/validation'
import { currentDate } from './currentDate'
import { useWorkWeek } from './useWorkWeek'
import { useWorkerProfileStore } from '../stores/workerProfile'

/**
 * As preferências das melhores datas, as sugestões e a que está desenhada no ano. As folgas começam
 * do perfil compartilhado e voltam para ele.
 */
export function useVacationPlanner() {
  const store = useWorkerProfileStore()
  const today = currentDate()
  const earliestStart = firstNoticedStart(today)
  const lastValid = useQuerySync(
    (query) => parsePlanner(query, today, store.profile),
    serializePlanner,
  )
  const initial = lastValid.value

  const year = ref(initial.year)
  const { paidRestDays, otherDaysOff, workWeek } = useWorkWeek(initial.workWeek)
  const chosenDays = ref(initial.daysToTake)
  const periodDays = shallowRef(initial.periodDays)
  const countOptionalDays = ref(initial.countOptionalDays)
  const chosenHolidays = shallowRef([...initial.localHolidays].sort(compareDates))

  // A divisão de um total não serve para outro: volta a um período só.
  const daysToTake = computed({
    get: () => chosenDays.value,
    set: (days: number) => {
      chosenDays.value = days
      periodDays.value = [days]
    },
  })

  // O feriado de um ano fora da busca continua guardado, e volta junto com o ano.
  const localHolidays = computed(() => holidaysOfPlan(chosenHolidays.value, year.value))

  function addHoliday(date: PlainDate) {
    chosenHolidays.value = [...chosenHolidays.value, date].sort(compareDates)
  }

  function removeHoliday(date: PlainDate) {
    chosenHolidays.value = chosenHolidays.value.filter((other) => compareDates(other, date) !== 0)
  }

  const input = computed<PlannerState>(() => ({
    year: year.value,
    workWeek: workWeek.value,
    daysToTake: daysToTake.value,
    periodDays: periodDays.value,
    localHolidays: localHolidays.value,
    countOptionalDays: countOptionalDays.value,
  }))

  const validation = computed<ValidationResult<PlannerField>>(() => validatePlanner(input.value))
  const errors = computed(() => (validation.value.ok ? {} : validation.value.errors))

  watch(input, (current) => {
    if (validation.value.ok) lastValid.value = current
  })

  watch(workWeek, (current) => store.update({ workWeek: current }), { immediate: true })

  // A busca é a parte cara: só roda de novo quando o formulário válido muda.
  const suggestions = computed(() =>
    suggestVacations(lastValid.value.periodDays, { ...lastValid.value, earliestStart }),
  )
  const selected = ref(0)
  watch(suggestions, () => (selected.value = 0))

  const markFor = computed(() =>
    plannerMarks(suggestions.value[selected.value]?.periods ?? [], lastValid.value),
  )

  const years = computed(() =>
    yearChoices(Math.min(earliestStart.year, MAX_YEAR), lastValid.value.year),
  )
  const splits = computed(() => splitChoices(daysToTake.value, periodDays.value))
  /** O ano e o total de que as sugestões falam. */
  const result = computed(() => {
    const { year, daysToTake } = lastValid.value

    return {
      year,
      daysToTake,
      note: noticeNote(year, earliestStart),
      emptyMessage: emptyMessage(year, earliestStart),
    }
  })

  const linkQuery = (period: VacationPeriod) =>
    vacationLinkQuery(period, lastValid.value.workWeek, lastValid.value.daysToTake)
  const shareQuery = computed(() => serializePlanner(lastValid.value))

  return {
    year,
    years,
    daysToTake,
    periodDays,
    splits,
    countOptionalDays,
    paidRestDays,
    otherDaysOff,
    localHolidays,
    addHoliday,
    removeHoliday,
    errors,
    result,
    suggestions,
    selected,
    markFor,
    linkQuery,
    shareQuery,
  }
}
