<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseInput from '@/shared/components/base/BaseInput.vue'

interface Props {
  label: string
  error?: string
  /** Help text under the field. An error takes its place. */
  hint?: string
}

const { label, error, hint } = defineProps<Props>()

/** A whole number. `NaN` means the field holds none (empty or unreadable). */
const model = defineModel<number>({ required: true })

const toCount = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text) : NaN)
const toText = (count: number) => (Number.isNaN(count) ? '' : String(count))

// The text is kept apart from the number so that typing is never rewritten under the cursor.
const text = ref(toText(model.value))

const formatError = computed(() =>
  text.value.trim() && Number.isNaN(toCount(text.value))
    ? 'Digite um número inteiro, sem vírgula.'
    : undefined,
)

function onType(value: string) {
  text.value = value
  model.value = toCount(value)
}

// Only a change that did not come from the text (a link, a switch) rewrites it.
watch(model, (count) => {
  if (!Object.is(count, toCount(text.value))) text.value = toText(count)
})
</script>

<template>
  <BaseInput
    :model-value="text"
    :label="label"
    :error="formatError ?? error"
    :hint="hint"
    inputmode="numeric"
    autocomplete="off"
    @update:model-value="onType"
  />
</template>
