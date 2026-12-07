<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseInput from '@/shared/components/base/BaseInput.vue'
import { formatBRL, parseBRL } from '@/shared/core/money'

interface Props {
  label: string
  error?: string
  /** Help text under the field. An error takes its place. */
  hint?: string
}

const { label, error, hint } = defineProps<Props>()

/** Integer cents. `NaN` means the field holds no amount (empty or unreadable). */
const model = defineModel<number>({ required: true })

// A trailing comma is someone halfway through typing the decimals, not a mistake.
const toCentsValue = (text: string) => parseBRL(text.replace(/,$/, '')) ?? NaN
const toText = (cents: number) => (Number.isNaN(cents) ? '' : formatBRL(cents))

// The text is kept apart from the amount so that typing is never rewritten under the cursor.
const text = ref(toText(model.value))

const formatError = computed(() =>
  text.value.trim() && Number.isNaN(toCentsValue(text.value))
    ? 'Digite o valor no formato 1.234,56.'
    : undefined,
)

function onType(value: string) {
  text.value = value
  model.value = toCentsValue(value)
}

function onBlur() {
  const cents = toCentsValue(text.value)

  // Unreadable text stays as typed, so the person can fix it.
  if (!Number.isNaN(cents)) text.value = toText(cents)
}

// Only a change that did not come from the text (a link, a reset) rewrites it.
watch(model, (cents) => {
  if (!Object.is(cents, toCentsValue(text.value))) text.value = toText(cents)
})
</script>

<template>
  <BaseInput
    :model-value="text"
    :label="label"
    :error="formatError ?? error"
    :hint="hint"
    inputmode="decimal"
    autocomplete="off"
    @update:model-value="onType"
    @blur="onBlur"
  />
</template>
