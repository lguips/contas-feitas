<script setup lang="ts">
import { computed } from 'vue'
import BaseSwitch from '@/shared/components/base/BaseSwitch.vue'
import MoneyInput from '@/shared/components/MoneyInput.vue'
import type { PlainDate, Weekday } from '@/shared/core/dates'
import type { VacationField } from '../core/validation'
import CountInput from './CountInput.vue'
import WorkWeekFields from './WorkWeekFields.vue'

interface Props {
  start: PlainDate
  /** Whether the 13th salary can come with a vacation starting on that date. */
  canAdvance: boolean
  errors?: Partial<Record<VacationField, string>>
}

const { start, canAdvance, errors = {} } = defineProps<Props>()

const salaryCents = defineModel<number>('salaryCents', { required: true })
const averageExtrasCents = defineModel<number>('averageExtrasCents', { required: true })
const dependents = defineModel<number>('dependents', { required: true })
const paidRestDays = defineModel<readonly Weekday[]>('paidRestDays', { required: true })
const otherDaysOff = defineModel<readonly Weekday[]>('otherDaysOff', { required: true })
const days = defineModel<number>('days', { required: true })
const sellsDays = defineModel<boolean>('sellsDays', { required: true })
const advanceThirteenth = defineModel<boolean>('advanceThirteenth', { required: true })

// The wish is kept for when the start moves to another month, but it shows as off meanwhile.
const advance = computed({
  get: () => canAdvance && advanceThirteenth.value,
  set: (value: boolean) => (advanceThirteenth.value = value),
})

const advanceHint = computed(() => {
  if (canAdvance) return '1ª parcela junto com as férias, pedida em janeiro'

  const month = start.month === 1 ? 'janeiro' : 'dezembro'

  return `Não entra nestas férias: a 1ª parcela é paga de fevereiro a novembro, e o início é em ${month}.`
})
</script>

<template>
  <!-- There is nothing to submit: the result follows each keystroke. -->
  <form aria-label="Dados das férias" class="flex flex-col gap-4" @submit.prevent>
    <MoneyInput v-model="salaryCents" label="Salário bruto" :error="errors.salaryCents" />
    <MoneyInput
      v-model="averageExtrasCents"
      label="Média de adicionais"
      :error="errors.averageExtrasCents"
    />
    <CountInput v-model="dependents" label="Dependentes" :error="errors.dependents" />
    <WorkWeekFields
      v-model:paid-rest-days="paidRestDays"
      v-model:other-days-off="otherDaysOff"
      :error="errors.workWeek"
    />
    <hr class="border-border" />
    <CountInput
      v-model="days"
      label="Dias neste período"
      hint="As férias podem ser divididas em até 3 períodos: um com 14 dias ou mais, os outros com 5 ou mais."
      :error="errors.days"
    />
    <BaseSwitch v-model="sellsDays" label="Vender 10 dias" hint="Abono pecuniário" />
    <BaseSwitch
      v-model="advance"
      label="Adiantar o 13º"
      :hint="advanceHint"
      :disabled="!canAdvance"
    />
  </form>
</template>
