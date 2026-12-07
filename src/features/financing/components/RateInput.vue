<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseInput from '@/shared/components/base/BaseInput.vue'
import BaseSegmented from '@/shared/components/base/BaseSegmented.vue'
import { formatPercent, monthlyToYearly, parsePercent, yearlyToMonthly } from '../core/rates'
import type { RateUnit } from '../core/types'

interface Props {
  error?: string
}

const { error } = defineProps<Props>()

/** Decimal rate in the chosen unit. `NaN` means the field holds no rate (empty or unreadable). */
const model = defineModel<number>({ required: true })
// Switching the unit never rewrites the number: it says what the typed number means.
const unit = defineModel<RateUnit>('unit', { required: true })

const UNIT_OPTIONS: readonly { value: RateUnit; label: string }[] = [
  { value: 'yearly', label: 'a.a.' },
  { value: 'monthly', label: 'a.m.' },
]

const toRate = (text: string) => parsePercent(text) ?? NaN
const toText = (rate: number) => (Number.isNaN(rate) ? '' : formatPercent(rate, 6))

// The text is kept apart from the rate so that typing is never rewritten under the cursor.
const text = ref(toText(model.value))

const formatError = computed(() =>
  text.value.trim() && Number.isNaN(toRate(text.value))
    ? 'Digite a taxa em números, como 10,5.'
    : undefined,
)

const message = computed(() => formatError.value ?? error)

const equivalent = computed(() => {
  // An out of range rate gets no equivalent: its error is what matters.
  if (message.value || Number.isNaN(model.value)) return undefined

  return unit.value === 'yearly'
    ? `Equivale a ${formatPercent(yearlyToMonthly(model.value), 4)}% a.m.`
    : `Equivale a ${formatPercent(monthlyToYearly(model.value), 4)}% a.a.`
})

function onType(value: string) {
  text.value = value
  model.value = toRate(value)
}

function onBlur() {
  const rate = toRate(text.value)

  // Unreadable text stays as typed, so the person can fix it.
  if (!Number.isNaN(rate)) text.value = toText(rate)
}

// Only a change that did not come from the text (a link, a reset) rewrites it.
watch(model, (rate) => {
  if (!Object.is(rate, toRate(text.value))) text.value = toText(rate)
})
</script>

<template>
  <BaseInput
    :model-value="text"
    label="Taxa de juros (%)"
    :error="message"
    :hint="equivalent"
    inputmode="decimal"
    autocomplete="off"
    @update:model-value="onType"
    @blur="onBlur"
  >
    <template #addon>
      <BaseSegmented v-model="unit" label="Unidade da taxa" :options="UNIT_OPTIONS" />
    </template>
  </BaseInput>
</template>
