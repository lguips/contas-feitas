<script setup lang="ts">
import { computed } from 'vue'
import CalendarLegend from './CalendarLegend.vue'
import { miniDayClasses } from './calendarMarks'
import {
  monthDays,
  MONTH_NAMES,
  monthSummary,
  WEEKDAY_LETTERS,
  type LegendItem,
  type MarkFor,
} from '@/shared/core/calendar'
import { dayOfWeek } from '@/shared/core/dates'

// Read only, and drawn without the library: there is nothing to pick or to navigate.
interface Props {
  year: number
  markFor?: MarkFor
  legend?: readonly LegendItem[]
}

const { year, markFor = () => undefined, legend = [] } = defineProps<Props>()

const months = computed(() =>
  MONTH_NAMES.map((name, index) => {
    const month = index + 1
    const days = monthDays(year, month)

    return {
      name,
      summary: monthSummary(year, month, markFor),
      blanks: dayOfWeek(days[0]!),
      days: days.map((date) => {
        const mark = markFor(date)

        return { number: date.day, note: mark?.note, classes: miniDayClasses(mark?.kinds ?? []) }
      }),
    }
  }),
)
</script>

<template>
  <div class="@container">
    <CalendarLegend v-if="legend.length" :items="legend" mini class="mb-3" />

    <ul class="grid grid-cols-2 gap-x-3 gap-y-4 @lg:grid-cols-3 @lg:gap-x-4.5 @lg:gap-y-5">
      <li v-for="month in months" :key="month.name">
        <h3 class="mb-1 font-sans text-[13px] font-bold">{{ month.name }}</h3>
        <!-- One image per month, named by its marked days: 365 cells read one by one would bury
             them. -->
        <div
          role="img"
          :aria-label="month.summary"
          class="grid grid-cols-7 gap-px text-center text-[10px] @lg:gap-0.5 @lg:text-[11px]"
        >
          <span
            v-for="(letter, index) in WEEKDAY_LETTERS"
            :key="index"
            class="font-semibold text-muted-foreground"
          >
            {{ letter }}
          </span>
          <span v-for="blank in month.blanks" :key="`blank-${blank}`"></span>
          <span v-for="day in month.days" :key="day.number" :title="day.note" :class="day.classes">
            {{ day.number }}
          </span>
        </div>
      </li>
    </ul>
  </div>
</template>
