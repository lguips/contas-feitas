<script setup lang="ts" generic="T extends string | number">
import { useId } from 'vue'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'

interface Option {
  value: T
  /** Short text on the chip. */
  label: string
  /** Full name, read in place of the short text. */
  name: string
  disabled?: boolean
}

interface Props {
  label: string
  options: readonly Option[]
  /** Chips per row: 7 for the days of a week, 6 for the months of a year. */
  columns?: 6 | 7
  /** Help text under the chips. An error takes its place. */
  hint?: string
  error?: string
}

const { label, options, columns = 7, hint, error } = defineProps<Props>()
/** Any number of options, none included. */
const model = defineModel<readonly T[]>({ required: true })

const id = useId()
const messageId = `${id}-message`

function onChange(value: unknown) {
  const picked = Array.isArray(value) ? value : []

  // In the order of the options, whatever the order of the taps.
  model.value = options.map((option) => option.value).filter((option) => picked.includes(option))
}
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <p :id="id" class="text-sm font-medium text-muted-foreground">{{ label }}</p>
    <ToggleGroup
      type="multiple"
      :model-value="[...model]"
      :aria-labelledby="id"
      :aria-describedby="error || hint ? messageId : undefined"
      :spacing="1"
      class="grid w-full"
      :class="columns === 6 ? 'grid-cols-6' : 'grid-cols-7'"
      @update:model-value="onChange"
    >
      <ToggleGroupItem
        v-for="option in options"
        :key="option.value"
        :value="option.value"
        :disabled="option.disabled"
        :aria-label="option.name"
        class="h-11 min-w-0 rounded-[7px] border border-border bg-input px-0 text-xs font-semibold text-muted-foreground data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground lg:h-9"
      >
        {{ option.label }}
      </ToggleGroupItem>
    </ToggleGroup>
    <p v-if="error" :id="messageId" class="text-xs text-destructive">{{ error }}</p>
    <p v-else-if="hint" :id="messageId" class="text-xs text-muted-foreground">{{ hint }}</p>
  </div>
</template>
