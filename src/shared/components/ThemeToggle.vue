<script setup lang="ts">
import { useId } from 'vue'
import { useTheme, type ThemeMode } from '@/shared/composables/useTheme'

const options: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Sistema' },
]

const { mode } = useTheme()
const name = useId()
</script>

<template>
  <!-- Native radios: arrow keys and screen reader support come from the browser. -->
  <fieldset class="flex gap-0.5 rounded-lg border bg-background p-[3px]">
    <legend class="sr-only">Tema</legend>
    <label
      v-for="option in options"
      :key="option.value"
      class="flex h-11 cursor-pointer items-center rounded-[7px] px-3 text-[13px] font-medium text-muted-foreground has-checked:bg-card has-checked:text-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring lg:h-[34px] dark:has-checked:bg-border"
    >
      <input v-model="mode" type="radio" :name="name" :value="option.value" class="sr-only" />
      {{ option.label }}
    </label>
  </fieldset>
</template>
