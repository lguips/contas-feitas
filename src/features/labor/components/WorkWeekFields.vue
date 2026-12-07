<script setup lang="ts">
import { computed } from 'vue'
import BaseChips from '@/shared/components/base/BaseChips.vue'
import BaseSelect from '@/shared/components/base/BaseSelect.vue'
import type { Weekday } from '@/shared/core/dates'
import { WEEKDAY_NAMES } from '../core/date-labels'

interface Props {
  error?: string
}

const { error } = defineProps<Props>()

const paidRestDays = defineModel<readonly Weekday[]>('paidRestDays', { required: true })
const otherDaysOff = defineModel<readonly Weekday[]>('otherDaysOff', { required: true })

const WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6]
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const toValue = (days: readonly Weekday[]) => days.join(',')

// One day is the rule; Saturday with Sunday happens by agreement. A link may bring another
// combination, which gets its own option so that the field still shows it.
const restOptions = computed(() => {
  const choices: (readonly Weekday[])[] = [...WEEKDAYS.map((day) => [day]), [0, 6]]
  const current = toValue(paidRestDays.value)

  if (!choices.some((days) => toValue(days) === current)) choices.push(paidRestDays.value)

  return choices.map((days) => ({
    value: toValue(days),
    label: capitalize(days.map((day) => WEEKDAY_NAMES[day]).join(' e ')),
  }))
})

const rest = computed({
  get: () => toValue(paidRestDays.value),
  set: (value: string) =>
    (paidRestDays.value = value.split(',').map((day) => Number(day) as Weekday)),
})

const dayOptions = computed(() =>
  WEEKDAYS.map((day) => ({
    value: day,
    label: WEEKDAY_NAMES[day].charAt(0).toUpperCase(),
    name: capitalize(WEEKDAY_NAMES[day]),
    disabled: paidRestDays.value.includes(day),
  })),
)
</script>

<template>
  <div class="flex flex-col gap-4">
    <BaseSelect v-model="rest" label="Repouso semanal remunerado" :options="restOptions" />
    <BaseChips
      v-model="otherDaysOff"
      label="Outros dias de folga"
      :options="dayOptions"
      :error="error"
    />
  </div>
</template>
