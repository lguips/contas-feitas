<script setup lang="ts">
import { useId } from 'vue'

interface Props {
  label: string
  hint?: string
  disabled?: boolean
}

const { label, hint, disabled = false } = defineProps<Props>()
const model = defineModel<boolean>({ required: true })

const id = useId()
const labelId = `${id}-label`
const hintId = `${id}-hint`
</script>

<template>
  <!-- A native button with the switch role needs no library. The whole row is the target. -->
  <button
    type="button"
    role="switch"
    :aria-checked="model"
    :aria-labelledby="labelId"
    :aria-describedby="hint ? hintId : undefined"
    :disabled="disabled"
    class="group flex min-h-11 w-full items-start gap-2.5 rounded-lg py-0.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default"
    @click="model = !model"
  >
    <span
      aria-hidden="true"
      class="mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full bg-border p-0.5 transition-colors group-aria-checked:bg-primary group-disabled:opacity-50"
    >
      <span
        class="size-4 rounded-full bg-card ring-1 ring-muted-foreground transition-transform group-aria-checked:translate-x-4 group-aria-checked:ring-0"
      />
    </span>
    <span class="flex flex-col">
      <span :id="labelId" class="font-medium group-disabled:text-muted-foreground">
        {{ label }}
      </span>
      <span v-if="hint" :id="hintId" class="text-xs text-muted-foreground">{{ hint }}</span>
    </span>
  </button>
</template>
