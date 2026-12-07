<script setup lang="ts" generic="T extends { id: string; title: string }">
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/components/ui/accordion'

interface Props {
  items: readonly T[]
}

const { items } = defineProps<Props>()

// What goes under each title.
defineSlots<{ default(props: { item: T }): unknown }>()
</script>

<template>
  <!-- Closed answers stay in the page, so the browser's own search finds and opens them. -->
  <Accordion
    type="multiple"
    :unmount-on-hide="false"
    class="overflow-hidden rounded-xl border border-border bg-card"
  >
    <AccordionItem v-for="item in items" :key="item.id" :value="item.id">
      <AccordionTrigger
        class="min-h-13 cursor-pointer items-center gap-3 rounded-none px-4.5 py-2.5 font-sans font-semibold hover:no-underline focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-inset"
      >
        {{ item.title }}
      </AccordionTrigger>
      <AccordionContent class="px-4.5 pb-4">
        <slot :item="item" />
      </AccordionContent>
    </AccordionItem>
  </Accordion>
</template>
