<script setup lang="ts" generic="T extends string">
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'

interface Props {
  /** Accessible name of the group: the options alone rarely say what they choose. */
  label: string
  options: readonly { value: T; label: string }[]
  /** Lays the options out in a grid, for those too long to share one row. */
  columns?: 2
}

const { label, options, columns } = defineProps<Props>()
const model = defineModel<T>({ required: true })

function onChange(value: unknown) {
  // The library lets the active option be clicked off; one option is always selected here.
  const option = options.find((candidate) => candidate.value === value)

  if (option) model.value = option.value
}
</script>

<template>
  <!-- Track and active option colors come from the mockup. -->
  <ToggleGroup
    type="single"
    :model-value="model"
    :aria-label="label"
    :spacing="1"
    class="shrink-0 items-stretch border border-border bg-background p-1"
    :class="columns === 2 ? 'grid w-full grid-cols-2 *:only:col-span-2' : 'h-12 lg:h-11'"
    @update:model-value="onChange"
  >
    <ToggleGroupItem
      v-for="option in options"
      :key="option.value"
      :value="option.value"
      class="h-auto min-w-12 rounded-[7px] px-3 text-muted-foreground data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-xs dark:data-[state=on]:bg-border"
      :class="columns === 2 && 'min-h-11 lg:min-h-9'"
    >
      {{ option.label }}
    </ToggleGroupItem>
  </ToggleGroup>
</template>
