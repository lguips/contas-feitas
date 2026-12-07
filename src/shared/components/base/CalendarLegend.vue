<script setup lang="ts">
import { swatchClasses } from './calendarMarks'
import type { LegendItem } from '@/shared/core/calendar'
import { cn } from '@/shared/lib/utils'

// Part of BaseCalendar and BaseYearCalendar, not used on its own.
interface Props {
  items: readonly LegendItem[]
  mini?: boolean
}

const { items, mini = false } = defineProps<Props>()
</script>

<template>
  <ul class="flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-muted-foreground">
    <li v-for="item in items" :key="item.kind" class="flex items-center gap-1.5">
      <!-- A crossed out number says "blocked" better than a colored square. -->
      <span
        aria-hidden="true"
        :class="cn(swatchClasses(item.kind, mini), item.kind !== 'blocked' && 'size-3')"
      >
        {{ item.kind === 'blocked' ? '14' : '' }}
      </span>
      {{ item.label }}
    </li>
  </ul>
</template>
