<script setup lang="ts" generic="T extends string">
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'

interface Props {
  /** Accessible name of the tab list. */
  label: string
  tabs: readonly { value: T; label: string }[]
}

const { label, tabs } = defineProps<Props>()
const model = defineModel<T>({ required: true })

// One slot per tab, named after its value, plus the heading beside the tab list.
defineSlots<{ heading?(): unknown } & Record<T, () => unknown>>()

function onChange(value: string | number) {
  const tab = tabs.find((candidate) => candidate.value === value)

  if (tab) model.value = tab.value
}
</script>

<template>
  <Tabs :model-value="model" class="gap-3" @update:model-value="onChange">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <slot name="heading" />
      <!-- Same look as BaseSegmented (PLANO.md, section 3). -->
      <TabsList
        :aria-label="label"
        class="gap-1 border border-border bg-background p-1 group-data-horizontal/tabs:h-12 lg:group-data-horizontal/tabs:h-11"
      >
        <TabsTrigger
          v-for="tab in tabs"
          :key="tab.value"
          :value="tab.value"
          class="h-full min-w-12 cursor-pointer rounded-[7px] px-3 text-muted-foreground data-active:bg-card data-active:text-foreground dark:data-active:border-transparent dark:data-active:bg-border"
        >
          {{ tab.label }}
        </TabsTrigger>
      </TabsList>
    </div>

    <!-- The panel takes focus on Tab, and the library draws nothing when it does. -->
    <TabsContent
      v-for="tab in tabs"
      :key="tab.value"
      :value="tab.value"
      class="focus-visible:ring-ring rounded-sm focus-visible:ring-2"
    >
      <slot :name="tab.value" />
    </TabsContent>
  </Tabs>
</template>
