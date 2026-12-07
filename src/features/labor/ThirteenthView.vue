<script setup lang="ts">
import BaseCard from '@/shared/components/base/BaseCard.vue'
import ShareButton from '@/shared/components/ShareButton.vue'
import InstallmentCards from './components/InstallmentCards.vue'
import ResultHighlight from './components/ResultHighlight.vue'
import ThirteenthBreakdown from './components/ThirteenthBreakdown.vue'
import ThirteenthForm from './components/ThirteenthForm.vue'
import { useThirteenth } from './composables/useThirteenth'

const {
  years,
  year,
  salaryCents,
  averageExtrasCents,
  dependents,
  isNewHire,
  admission,
  monthsLostToAbsences,
  firstPaidWithVacation,
  errors,
  summary,
  resultYear,
  shareQuery,
} = useThirteenth()
</script>

<template>
  <div class="flex max-w-[75rem] flex-col gap-5">
    <p class="text-muted-foreground">
      Quanto vem em cada parcela, até que dia, e por que a segunda é menor.
    </p>

    <!-- Phone: the form, then the result. Desktop: side by side. -->
    <div class="grid gap-5 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
      <BaseCard>
        <h2 class="mb-4 font-sans text-[15px] font-semibold">Dados do 13º</h2>
        <ThirteenthForm
          v-model:year="year"
          v-model:salary-cents="salaryCents"
          v-model:average-extras-cents="averageExtrasCents"
          v-model:dependents="dependents"
          v-model:is-new-hire="isNewHire"
          v-model:admission="admission"
          v-model:months-lost-to-absences="monthsLostToAbsences"
          v-model:first-paid-with-vacation="firstPaidWithVacation"
          :years="years"
          :errors="errors"
        />
        <ShareButton :query="shareQuery" class="mt-5 w-full" />
      </BaseCard>

      <div class="flex min-w-0 flex-col gap-4 lg:gap-5">
        <ResultHighlight
          :label="`Seu 13º de ${resultYear}, líquido`"
          :amount-cents="summary.pay.netCents"
          :aside="`${summary.pay.months} de 12 meses`"
        />
        <template v-if="summary.pay.months > 0">
          <InstallmentCards :summary="summary" />
          <ThirteenthBreakdown :summary="summary" />
        </template>
        <p v-else class="rounded-lg bg-sac-soft px-3.5 py-2.5 text-sac-foreground">
          Nenhum mês do ano fechou 15 dias de trabalho, então não há 13º em {{ resultYear }}.
        </p>
      </div>
    </div>
  </div>
</template>
