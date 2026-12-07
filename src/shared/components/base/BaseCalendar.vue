<script setup lang="ts">
import { computed, useId } from 'vue'
import { CalendarDate, isSameMonth, type DateValue } from '@internationalized/date'
// The day button comes straight from the library: the generated one brings its own colors for
// selected and today, which would fight with the marks.
import { CalendarCellTrigger, CalendarRoot } from 'reka-ui'
import {
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHead,
  CalendarGridRow,
  CalendarHeadCell,
  CalendarHeader,
  CalendarHeading,
  CalendarNextButton,
  CalendarPrevButton,
} from '@/shared/components/ui/calendar'
import CalendarLegend from './CalendarLegend.vue'
import { dayClasses } from './calendarMarks'
import { dayLabel, type LegendItem, type MarkFor } from '@/shared/core/calendar'
import type { PlainDate } from '@/shared/core/dates'

interface Props {
  /** Accessible name; the month shown is added to it. */
  label: string
  markFor?: MarkFor
  /** First and last day that can be picked; the arrows stop at their months. */
  min?: PlainDate
  max?: PlainDate
  legend?: readonly LegendItem[]
}

const { label, markFor = () => undefined, min, max, legend = [] } = defineProps<Props>()

// The picked day. Every day can be picked, marked or not: whoever uses the calendar decides what to
// do with it, which includes explaining why vacation cannot start there.
const model = defineModel<PlainDate>({ required: true })

const headingId = useId()

// The generated arrows are small, faded boxes; the mockup has plain 44px ones, in both themes.
const arrowClasses = 'size-11 border-0 opacity-100 dark:bg-transparent'

const toLibraryDate = ({ year, month, day }: PlainDate) => new CalendarDate(year, month, day)

const selected = computed(() => toLibraryDate(model.value))
const minValue = computed(() => min && toLibraryDate(min))
const maxValue = computed(() => max && toLibraryDate(max))

function pick(value: DateValue | undefined) {
  if (value) model.value = { year: value.year, month: value.month, day: value.day }
}

function cellOf(value: DateValue, month: DateValue) {
  const date = { year: value.year, month: value.month, day: value.day }
  const mark = markFor(date)
  const outside = !isSameMonth(value, month)

  return {
    value,
    label: dayLabel(date, mark),
    tag: mark?.tag,
    classes: dayClasses(mark?.kinds ?? [], outside),
  }
}
</script>

<template>
  <CalendarRoot
    v-slot="{ grid, weekDays }"
    :model-value="selected"
    :min-value="minValue"
    :max-value="maxValue"
    :calendar-label="label"
    :week-starts-on="0"
    locale="pt-BR"
    fixed-weeks
    prevent-deselect
    @update:model-value="pick"
  >
    <CalendarHeader class="mb-1.5 justify-between px-0 pt-0">
      <CalendarPrevButton aria-label="Mês anterior" :class="arrowClasses" />
      <CalendarHeading
        :id="headingId"
        aria-live="polite"
        class="font-semibold first-letter:uppercase"
      />
      <CalendarNextButton aria-label="Próximo mês" :class="arrowClasses" />
    </CalendarHeader>

    <CalendarGrid
      v-for="month in grid"
      :key="month.value.toString()"
      role="grid"
      :aria-labelledby="headingId"
      class="block space-x-0"
    >
      <CalendarGridHead class="block">
        <CalendarGridRow class="grid grid-cols-7 gap-[3px]">
          <CalendarHeadCell
            v-for="(weekDay, index) in weekDays"
            :key="index"
            class="py-1 text-xs font-semibold"
          >
            {{ weekDay }}
          </CalendarHeadCell>
        </CalendarGridRow>
      </CalendarGridHead>
      <CalendarGridBody class="grid gap-[3px]">
        <CalendarGridRow
          v-for="(week, index) in month.rows"
          :key="index"
          class="grid grid-cols-7 gap-[3px]"
        >
          <CalendarCell
            v-for="cell in week.map((day) => cellOf(day, month.value))"
            :key="cell.value.toString()"
            :date="cell.value"
            class="[&:has([data-selected])]:bg-transparent"
          >
            <CalendarCellTrigger
              as="button"
              type="button"
              :day="cell.value"
              :month="month.value"
              :aria-label="cell.label"
              :class="cell.classes"
            >
              {{ cell.value.day }}
              <!-- Inline-block inside a block: the strike of a blocked day stays off the word. -->
              <span v-if="cell.tag">
                <span class="inline-block text-[9px] font-bold uppercase">{{ cell.tag }}</span>
              </span>
            </CalendarCellTrigger>
          </CalendarCell>
        </CalendarGridRow>
      </CalendarGridBody>
    </CalendarGrid>

    <CalendarLegend v-if="legend.length" :items="legend" class="mt-3" />
  </CalendarRoot>
</template>
