<script setup lang="ts">
import { computed } from 'vue'
import BaseSegmented from '@/shared/components/base/BaseSegmented.vue'
import BaseSelect from '@/shared/components/base/BaseSelect.vue'
import BaseSwitch from '@/shared/components/base/BaseSwitch.vue'
import type { PlainDate, Weekday } from '@/shared/core/dates'
import { DAYS_TO_TAKE_OPTIONS, type PlannerField } from '../core/validation'
import LocalHolidays from './LocalHolidays.vue'
import WorkWeekFields from './WorkWeekFields.vue'

interface Props {
  /** The years offered. */
  years: readonly number[]
  /** The ways to split the chosen days. */
  splits: readonly (readonly number[])[]
  localHolidays: readonly PlainDate[]
  errors?: Partial<Record<PlannerField, string>>
}

const { years, splits, localHolidays, errors = {} } = defineProps<Props>()
const emit = defineEmits<{ addHoliday: [date: PlainDate]; removeHoliday: [date: PlainDate] }>()

const year = defineModel<number>('year', { required: true })
const daysToTake = defineModel<number>('daysToTake', { required: true })
const periodDays = defineModel<readonly number[]>('periodDays', { required: true })
const countOptionalDays = defineModel<boolean>('countOptionalDays', { required: true })
const paidRestDays = defineModel<readonly Weekday[]>('paidRestDays', { required: true })
const otherDaysOff = defineModel<readonly Weekday[]>('otherDaysOff', { required: true })

const yearOptions = computed(() =>
  years.map((option) => ({ value: String(option), label: String(option) })),
)
const yearText = computed({
  get: () => String(year.value),
  set: (value: string) => (year.value = Number(value)),
})

const daysOptions = DAYS_TO_TAKE_OPTIONS.map((days) => ({
  value: String(days),
  label: `${days} dias`,
}))
const daysText = computed({
  get: () => String(daysToTake.value),
  set: (value: string) => (daysToTake.value = Number(value)),
})

const splitOptions = computed(() =>
  splits.map((split) => ({ value: split.join('+'), label: split.join(' + ') })),
)
const split = computed({
  get: () => periodDays.value.join('+'),
  set: (value: string) => (periodDays.value = value.split('+').map(Number)),
})
</script>

<template>
  <!-- There is nothing to submit: the suggestions follow each choice. -->
  <form
    aria-label="Preferências"
    class="grid gap-4 sm:grid-cols-2 sm:items-start xl:grid-cols-4"
    @submit.prevent
  >
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-1.5">
        <p aria-hidden="true" class="text-sm leading-none font-medium text-muted-foreground">Ano</p>
        <BaseSegmented
          v-model="yearText"
          label="Ano"
          :options="yearOptions"
          class="w-full *:flex-1"
        />
      </div>
      <div class="flex flex-col gap-1.5">
        <BaseSelect v-model="daysText" label="Dias de férias" :options="daysOptions" />
        <p class="text-xs text-muted-foreground">Sem contar os dias vendidos.</p>
      </div>
    </div>

    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-1.5">
        <p aria-hidden="true" class="text-sm leading-none font-medium text-muted-foreground">
          Como dividir
        </p>
        <BaseSegmented v-model="split" label="Como dividir" :options="splitOptions" :columns="2" />
        <p v-if="splits.length === 1" class="text-xs text-muted-foreground">
          Com {{ daysToTake }} dias, é um período só.
        </p>
      </div>
      <BaseSwitch
        v-model="countOptionalDays"
        label="Contar pontos facultativos"
        hint="Carnaval, Cinzas e Corpus Christi como folga"
      />
    </div>

    <WorkWeekFields
      v-model:paid-rest-days="paidRestDays"
      v-model:other-days-off="otherDaysOff"
      :error="errors.workWeek"
    />

    <div class="flex flex-col gap-4">
      <LocalHolidays
        :holidays="localHolidays"
        :year="year"
        @add="emit('addHoliday', $event)"
        @remove="emit('removeHoliday', $event)"
      />
      <slot />
    </div>
  </form>
</template>
