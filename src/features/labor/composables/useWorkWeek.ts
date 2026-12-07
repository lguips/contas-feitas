import { computed, shallowRef } from 'vue'
import type { Weekday } from '@/shared/core/dates'
import type { WorkWeek } from '../core/vacation-rules'

/** Os dois campos das folgas e a semana que eles formam. */
export function useWorkWeek(initial: WorkWeek) {
  const paidRestDays = shallowRef<readonly Weekday[]>(initial.paidRestDays)
  const chosenDaysOff = shallowRef<readonly Weekday[]>(initial.otherDaysOff)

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

  return { paidRestDays, otherDaysOff, workWeek }
}
