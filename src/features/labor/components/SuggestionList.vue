<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseButton from '@/shared/components/base/BaseButton.vue'
import { formatPlainDate } from '@/shared/core/dates'
import { formatDayMonth } from '../core/date-labels'
import type { UrlQuery } from '../core/url-state'
import type { Suggestion } from '../core/vacation-planner'
import type { VacationPeriod } from '../core/vacation-rules'

interface Props {
  suggestions: readonly Suggestion[]
  /** The vacation days every suggestion adds up to. */
  daysToTake: number
  /** The query that opens a period on the vacation page. */
  linkQuery: (period: VacationPeriod) => UrlQuery
  /** What was left out of the search. */
  note?: string
  emptyMessage: string
}

const { suggestions, daysToTake, linkQuery, note, emptyMessage } = defineProps<Props>()
/** Which suggestion the year shows. */
const selected = defineModel<number>('selected', { required: true })

// Ten cards would push the year far down on a phone.
const FIRST_SHOWN = 3
const expanded = ref(false)
watch(
  () => suggestions,
  () => (expanded.value = false),
)

const shown = computed(() => (expanded.value ? suggestions : suggestions.slice(0, FIRST_SHOWN)))
const hidden = computed(() => suggestions.length - shown.value.length)
</script>

<template>
  <section aria-label="Sugestões" class="flex flex-col gap-2.5">
    <h2 class="font-sans text-[15px] font-semibold">Melhores combinações</h2>
    <p v-if="note" class="text-xs text-muted-foreground">{{ note }}</p>
    <p v-if="!suggestions.length" role="status" class="rounded-lg border px-3.5 py-2.5 text-[13px]">
      {{ emptyMessage }}
    </p>

    <ul v-else class="flex flex-col gap-2.5">
      <li
        v-for="(suggestion, index) in shown"
        :key="suggestion.periods.map((period) => formatPlainDate(period.start)).join()"
        class="rounded-xl border bg-card px-4 py-3.5"
        :class="index === selected && 'border-primary ring-1 ring-primary'"
      >
        <button
          type="button"
          :aria-pressed="index === selected"
          class="flex min-h-11 w-full flex-col items-start gap-1 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click="selected = index"
        >
          <span class="text-base font-bold">
            {{ daysToTake }} dias viram {{ suggestion.restDays }} de descanso
          </span>
          <span
            class="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground"
          >
            +{{ suggestion.gainedDays }} {{ suggestion.gainedDays === 1 ? 'dia' : 'dias' }}
          </span>
        </button>

        <ul>
          <li
            v-for="period in suggestion.periods"
            :key="formatPlainDate(period.start)"
            class="mt-2.5 flex items-center justify-between gap-2.5 border-t pt-2.5 text-[13px]"
          >
            <div>
              <p class="font-bold tabular-nums">
                {{ formatDayMonth(period.start) }} a {{ formatDayMonth(period.lastDay) }} ·
                {{ period.days }} dias
              </p>
              <p class="text-xs text-muted-foreground">
                {{ period.restDays }} dias de descanso, de {{ formatDayMonth(period.restStart) }} a
                {{ formatDayMonth(period.restEnd) }}
              </p>
            </div>
            <RouterLink
              :to="{ name: 'vacation', query: linkQuery(period) }"
              :aria-label="`Calcular as férias que começam em ${formatDayMonth(period.start)}`"
              class="flex min-h-11 shrink-0 items-center rounded-md font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Calcular
            </RouterLink>
          </li>
        </ul>
      </li>
    </ul>

    <BaseButton v-if="hidden" variant="ghost" @click="expanded = true">
      Ver mais {{ hidden }} {{ hidden === 1 ? 'opção' : 'opções' }}
    </BaseButton>
  </section>
</template>
