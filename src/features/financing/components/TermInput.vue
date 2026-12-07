<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseInput from '@/shared/components/base/BaseInput.vue'
import { formatTermInYears, parseTerm } from '../core/term'

interface Props {
  error?: string
}

const { error } = defineProps<Props>()

/** Whole months. `NaN` means the field holds no term (empty or unreadable). */
const model = defineModel<number>({ required: true })

const toMonths = (text: string) => parseTerm(text) ?? NaN
const toText = (months: number) => (Number.isNaN(months) ? '' : String(months))

// The text is kept apart from the number so that typing is never rewritten under the cursor.
const text = ref(toText(model.value))

const formatError = computed(() =>
  text.value.trim() && Number.isNaN(toMonths(text.value))
    ? 'Digite o prazo em meses inteiros, como 360.'
    : undefined,
)

const message = computed(() => formatError.value ?? error)

const years = computed(() => {
  const term = formatTermInYears(model.value)

  return term && `= ${term}`
})

function onType(value: string) {
  text.value = value
  model.value = toMonths(value)
}

// Only a change that did not come from the text (a link, a reset) rewrites it.
watch(model, (months) => {
  if (!Object.is(months, toMonths(text.value))) text.value = toText(months)
})
</script>

<template>
  <BaseInput
    :model-value="text"
    label="Prazo (meses)"
    :error="message"
    :hint="years"
    inputmode="numeric"
    autocomplete="off"
    @update:model-value="onType"
  />
</template>
