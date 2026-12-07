<script setup lang="ts">
import BaseCard from '@/shared/components/base/BaseCard.vue'
import ShareButton from '@/shared/components/ShareButton.vue'
import PaymentTimeline from './components/PaymentTimeline.vue'
import ResultHighlight from './components/ResultHighlight.vue'
import VacationCalendar from './components/VacationCalendar.vue'
import VacationForm from './components/VacationForm.vue'
import { useVacation } from './composables/useVacation'
import { formatWeekdayDate } from './core/date-labels'

const {
  salaryCents,
  averageExtrasCents,
  dependents,
  paidRestDays,
  otherDaysOff,
  days,
  sellsDays,
  advanceThirteenth,
  start,
  picked,
  pick,
  errors,
  canAdvance,
  period,
  summary,
  markFor,
  message,
  shareQuery,
} = useVacation()
</script>

<template>
  <div class="flex max-w-[75rem] flex-col gap-5">
    <p class="text-muted-foreground">
      Escolha a data e veja quanto cai na conta, em que dia, e como fica o salário do mês.
    </p>

    <!-- Phone: the form, then the result. Desktop: side by side. -->
    <div class="grid gap-5 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
      <BaseCard>
        <h2 class="mb-4 font-sans text-[15px] font-semibold">Dados das férias</h2>
        <VacationForm
          v-model:salary-cents="salaryCents"
          v-model:average-extras-cents="averageExtrasCents"
          v-model:dependents="dependents"
          v-model:paid-rest-days="paidRestDays"
          v-model:other-days-off="otherDaysOff"
          v-model:days="days"
          v-model:sells-days="sellsDays"
          v-model:advance-thirteenth="advanceThirteenth"
          :start="start"
          :can-advance="canAdvance"
          :errors="errors"
        />
        <ShareButton :query="shareQuery" class="mt-5 w-full" />
      </BaseCard>

      <div class="flex min-w-0 flex-col gap-4 lg:gap-5">
        <ResultHighlight
          label="Você recebe antes de sair"
          :amount-cents="summary.pay.receipt.netCents"
          :aside="`até ${formatWeekdayDate(summary.dates.paymentDue.date)}`"
        />
        <VacationCalendar
          :picked="picked"
          :period="period"
          :dates="summary.dates"
          :mark-for="markFor"
          :message="message"
          :invalid-start="errors.start ? start : undefined"
          @update:picked="pick"
        />
        <PaymentTimeline
          :pay="summary.pay"
          :payment-date="summary.dates.paymentDue.date"
          :days="period.days"
          :sold-days="period.soldDays"
          :fallback-table-year="summary.fallbackTableYear"
        />
      </div>
    </div>
  </div>
</template>
