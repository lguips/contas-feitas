<script setup lang="ts">
import BaseCard from '@/shared/components/base/BaseCard.vue'
import ShareButton from '@/shared/components/ShareButton.vue'
import BalanceChart from './components/BalanceChart.vue'
import ComparisonSummary from './components/ComparisonSummary.vue'
import ExtraAmortization from './components/ExtraAmortization.vue'
import InstallmentsTable from './components/InstallmentsTable.vue'
import InterestSplitChart from './components/InterestSplitChart.vue'
import SimulationForm from './components/SimulationForm.vue'
import { useSimulation } from './composables/useSimulation'

const {
  principalCents,
  rate,
  rateUnit,
  months,
  extraMonthlyCents,
  errors,
  price,
  sac,
  extraEffect,
  shareQuery,
} = useSimulation()
</script>

<template>
  <div class="flex max-w-[75rem] flex-col gap-5">
    <p class="text-muted-foreground">
      Compare as tabelas Price e SAC e veja quanto a amortização extra economiza.
    </p>

    <!-- Phone: the form, then the result. Desktop: the form stays in view beside the result. -->
    <div class="grid gap-5 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
      <!-- On a short window the form scrolls by itself, so its end is never out of reach. -->
      <BaseCard class="lg:sticky lg:top-5 lg:max-h-[calc(100svh-2.5rem)] lg:overflow-y-auto">
        <h2 class="font-sans text-[15px] font-semibold">Dados do financiamento</h2>
        <p class="text-muted-foreground mb-4 text-xs">Recalcula enquanto você digita.</p>
        <SimulationForm
          v-model:principal-cents="principalCents"
          v-model:rate="rate"
          v-model:rate-unit="rateUnit"
          v-model:months="months"
          v-model:extra-monthly-cents="extraMonthlyCents"
          :errors="errors"
        />
        <ShareButton :query="shareQuery" label="Copiar link da simulação" class="mt-5 w-full" />
      </BaseCard>

      <div class="flex min-w-0 flex-col gap-4 lg:gap-5">
        <ComparisonSummary :price="price" :sac="sac" />
        <ExtraAmortization v-if="extraEffect" :effect="extraEffect" />
        <!-- Side by side when both fit, one under the other when they do not. -->
        <div class="flex flex-wrap gap-4 lg:gap-5">
          <BalanceChart :price="price" :sac="sac" class="flex-[1_1_23.75rem]" />
          <InterestSplitChart :price="price" :sac="sac" class="flex-[1_1_23.75rem]" />
        </div>
        <InstallmentsTable :price="price" :sac="sac" />
      </div>
    </div>
  </div>
</template>
