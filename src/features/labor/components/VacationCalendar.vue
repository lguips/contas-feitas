<script setup lang="ts">
import { computed } from 'vue'
import BaseCalendar from '@/shared/components/base/BaseCalendar.vue'
import BaseCard from '@/shared/components/base/BaseCard.vue'
import type { MarkFor } from '@/shared/core/calendar'
import type { PlainDate } from '@/shared/core/dates'
import { formatDayMonth, formatShortWeekdayDate } from '../core/date-labels'
import { VACATION_LEGEND } from '../core/vacation-calendar'
import type { VacationDates, VacationPeriod } from '../core/vacation-rules'
import { paymentExplanation } from '../core/vacation-summary'
import { MAX_VACATION_START, MIN_VACATION_START } from '../core/validation'

interface Props {
  /** The vacation the result is about, with its dates. */
  period: VacationPeriod
  dates: VacationDates
  markFor: MarkFor
  /** What there is to say about the picked day. */
  message: string
  /** The chosen start, when it no longer holds. */
  invalidStart?: PlainDate
}

const { period, dates, markFor, message, invalidStart } = defineProps<Props>()

const picked = defineModel<PlainDate>('picked', { required: true })

const entries = computed(() => [
  { term: 'Primeiro dia', date: period.start },
  { term: 'Último dia', date: dates.lastDay },
  { term: 'Volta ao trabalho', date: dates.returnDate },
  { term: 'Pagamento até', date: dates.paymentDue.date },
])
</script>

<template>
  <BaseCard role="region" aria-label="Calendário" class="@container">
    <h2 class="font-sans text-[15px] font-semibold">Quando começa?</h2>
    <p class="mb-3 text-xs text-muted-foreground">Toque num dia para saber se pode.</p>

    <!-- The dates go beside the calendar when the card is wide enough, not the window. -->
    <div
      class="grid gap-5 @[34rem]:grid-cols-[minmax(0,20rem)_minmax(14.5rem,1fr)] @[34rem]:items-start"
    >
      <BaseCalendar
        v-model="picked"
        label="Início das férias"
        :mark-for="markFor"
        :min="MIN_VACATION_START"
        :max="MAX_VACATION_START"
        :legend="VACATION_LEGEND"
      />

      <div class="flex flex-col gap-3">
        <p aria-live="polite" class="rounded-lg border px-3.5 py-2.5 text-[13px]">{{ message }}</p>
        <p v-if="invalidStart" role="alert" class="text-[13px] text-destructive">
          As férias não podem mais começar em {{ formatDayMonth(invalidStart) }}. Toque em outro
          dia; até lá, o resultado é o anterior.
        </p>
        <dl class="grid grid-cols-2 gap-2.5">
          <div v-for="entry in entries" :key="entry.term" class="rounded-lg border px-2.5 py-2">
            <dt class="text-xs text-muted-foreground">{{ entry.term }}</dt>
            <dd class="text-[15px] font-bold whitespace-nowrap tabular-nums">
              {{ formatShortWeekdayDate(entry.date) }}
            </dd>
          </div>
        </dl>
        <p class="text-xs text-muted-foreground">{{ paymentExplanation(dates.paymentDue) }}</p>
      </div>
    </div>
  </BaseCard>
</template>
