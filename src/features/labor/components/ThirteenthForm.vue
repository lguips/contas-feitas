<script setup lang="ts">
import { computed } from 'vue'
import BaseChips from '@/shared/components/base/BaseChips.vue'
import BaseInput from '@/shared/components/base/BaseInput.vue'
import BaseSegmented from '@/shared/components/base/BaseSegmented.vue'
import BaseSwitch from '@/shared/components/base/BaseSwitch.vue'
import MoneyInput from '@/shared/components/MoneyInput.vue'
import { MONTH_NAMES } from '@/shared/core/calendar'
import { formatPlainDate, parsePlainDate, type PlainDate } from '@/shared/core/dates'
import type { ThirteenthField } from '../core/validation'
import CountInput from './CountInput.vue'

interface Props {
  /** The years offered. */
  years: readonly number[]
  errors?: Partial<Record<ThirteenthField, string>>
}

const { years, errors = {} } = defineProps<Props>()

const year = defineModel<number>('year', { required: true })
const salaryCents = defineModel<number>('salaryCents', { required: true })
const averageExtrasCents = defineModel<number>('averageExtrasCents', { required: true })
const dependents = defineModel<number>('dependents', { required: true })
const isNewHire = defineModel<boolean>('isNewHire', { required: true })
/** `null` while the field is empty or holds half a date. */
const admission = defineModel<PlainDate | null>('admission', { required: true })
const monthsLostToAbsences = defineModel<readonly number[]>('monthsLostToAbsences', {
  required: true,
})
const firstPaidWithVacation = defineModel<boolean>('firstPaidWithVacation', { required: true })

const MONTHS = MONTH_NAMES.map((name, index) => ({
  value: index + 1,
  label: name.slice(0, 3),
  name,
}))

const yearOptions = computed(() =>
  years.map((option) => ({ value: String(option), label: String(option) })),
)
const yearText = computed({
  get: () => String(year.value),
  set: (value: string) => (year.value = Number(value)),
})
const admissionText = computed({
  get: () => (admission.value ? formatPlainDate(admission.value) : ''),
  set: (value: string) => (admission.value = parsePlainDate(value)),
})
</script>

<template>
  <!-- There is nothing to submit: the result follows each keystroke. -->
  <form aria-label="Dados do 13º" class="flex flex-col gap-4" @submit.prevent>
    <div class="flex flex-col gap-1.5">
      <p aria-hidden="true" class="text-sm font-medium text-muted-foreground">Ano</p>
      <BaseSegmented
        v-model="yearText"
        label="Ano"
        :options="yearOptions"
        class="w-full *:flex-1"
      />
    </div>
    <MoneyInput v-model="salaryCents" label="Salário bruto" :error="errors.salaryCents" />
    <MoneyInput
      v-model="averageExtrasCents"
      label="Média de adicionais"
      :error="errors.averageExtrasCents"
    />
    <CountInput v-model="dependents" label="Dependentes" :error="errors.dependents" />
    <BaseSwitch
      v-model="isNewHire"
      label="Entrei na empresa neste ano"
      hint="Mostra o campo da data de admissão"
    />
    <BaseInput
      v-if="isNewHire"
      v-model="admissionText"
      type="date"
      label="Data de admissão"
      :min="`${year}-01-01`"
      :max="`${year}-12-31`"
      hint="Em branco, a conta é do ano inteiro."
      :error="errors.hiredOn"
    />
    <BaseChips
      v-model="monthsLostToAbsences"
      label="Meses com menos de 15 dias trabalhados"
      :options="MONTHS"
      :columns="6"
      hint="Marque só por faltas sem justificativa."
      :error="errors.monthsLostToAbsences"
    />
    <BaseSwitch
      v-model="firstPaidWithVacation"
      label="Já recebi a 1ª parcela nas férias"
      hint="Pedida em janeiro"
    />
  </form>
</template>
