<script setup lang="ts">
import BaseCard from '@/shared/components/base/BaseCard.vue'
import BaseYearCalendar from '@/shared/components/base/BaseYearCalendar.vue'
import ShareButton from '@/shared/components/ShareButton.vue'
import PlannerForm from './components/PlannerForm.vue'
import SuggestionList from './components/SuggestionList.vue'
import { useVacationPlanner } from './composables/useVacationPlanner'
import { PLANNER_LEGEND } from './core/planner-calendar'

const {
  year,
  years,
  daysToTake,
  periodDays,
  splits,
  countOptionalDays,
  paidRestDays,
  otherDaysOff,
  localHolidays,
  addHoliday,
  removeHoliday,
  errors,
  result,
  suggestions,
  selected,
  markFor,
  linkQuery,
  shareQuery,
} = useVacationPlanner()
</script>

<template>
  <div class="flex max-w-[75rem] flex-col gap-5">
    <p class="text-muted-foreground">
      As datas permitidas que mais emendam com folgas e feriados. Quem marca as férias é o
      empregador; leve a sugestão para a conversa.
    </p>

    <BaseCard>
      <PlannerForm
        v-model:year="year"
        v-model:days-to-take="daysToTake"
        v-model:period-days="periodDays"
        v-model:count-optional-days="countOptionalDays"
        v-model:paid-rest-days="paidRestDays"
        v-model:other-days-off="otherDaysOff"
        :years="years"
        :splits="splits"
        :local-holidays="localHolidays"
        :errors="errors"
        @add-holiday="addHoliday"
        @remove-holiday="removeHoliday"
      >
        <ShareButton :query="shareQuery" class="w-full" />
      </PlannerForm>
    </BaseCard>

    <p
      v-if="countOptionalDays"
      class="rounded-lg bg-sac-soft px-3.5 py-2.5 text-[13px] text-sac-foreground"
    >
      A Quarta-feira de Cinzas conta como folga o dia inteiro, embora a portaria federal a libere só
      até as 14h.
    </p>

    <!-- Narrow: the suggestions, then the year. Wide: side by side. -->
    <div class="grid gap-5 xl:grid-cols-[22.5rem_minmax(0,1fr)] xl:items-start">
      <SuggestionList
        v-model:selected="selected"
        :suggestions="suggestions"
        :days-to-take="result.daysToTake"
        :link-query="linkQuery"
        :note="result.note"
        :empty-message="result.emptyMessage"
      />
      <BaseCard role="region" aria-label="Ano inteiro">
        <h2 class="mb-3 font-sans text-[15px] font-semibold">{{ result.year }} inteiro</h2>
        <BaseYearCalendar :year="result.year" :mark-for="markFor" :legend="PLANNER_LEGEND" />
      </BaseCard>
    </div>
  </div>
</template>
