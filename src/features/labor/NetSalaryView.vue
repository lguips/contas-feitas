<script setup lang="ts">
import BaseCard from '@/shared/components/base/BaseCard.vue'
import ShareButton from '@/shared/components/ShareButton.vue'
import FgtsDeposit from './components/FgtsDeposit.vue'
import GrossBreakdown from './components/GrossBreakdown.vue'
import IncomeTaxSteps from './components/IncomeTaxSteps.vue'
import InssBrackets from './components/InssBrackets.vue'
import NetSalaryForm from './components/NetSalaryForm.vue'
import ResultHighlight from './components/ResultHighlight.vue'
import { useNetSalary } from './composables/useNetSalary'

const {
  mode,
  salaryCents,
  targetNetCents,
  averageExtrasCents,
  dependents,
  transitCostCents,
  alimonyCents,
  otherDeductionsCents,
  errors,
  summary,
  shareQuery,
} = useNetSalary()
</script>

<template>
  <div class="flex max-w-[75rem] flex-col gap-5">
    <p class="text-muted-foreground">
      Quanto cai na conta, para onde vai o resto e quanto pedir de bruto.
    </p>

    <!-- Phone: the form, then the result. Desktop: side by side. -->
    <div class="grid gap-5 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
      <BaseCard>
        <NetSalaryForm
          v-model:mode="mode"
          v-model:salary-cents="salaryCents"
          v-model:target-net-cents="targetNetCents"
          v-model:average-extras-cents="averageExtrasCents"
          v-model:dependents="dependents"
          v-model:transit-cost-cents="transitCostCents"
          v-model:alimony-cents="alimonyCents"
          v-model:other-deductions-cents="otherDeductionsCents"
          :errors="errors"
        />
        <ShareButton :query="shareQuery" class="mt-5 w-full" />
      </BaseCard>

      <div class="flex min-w-0 flex-col gap-4 lg:gap-5">
        <ResultHighlight
          :label="summary.headline.label"
          :amount-cents="summary.headline.amountCents"
          :aside="summary.headline.aside"
        />
        <p
          v-if="summary.surplusNote"
          class="rounded-lg bg-sac-soft px-3.5 py-2.5 text-sac-foreground"
        >
          {{ summary.surplusNote }}
        </p>
        <GrossBreakdown :summary="summary" />
        <FgtsDeposit :amount-cents="summary.pay.fgtsCents" />
        <InssBrackets :summary="summary" />
        <IncomeTaxSteps :summary="summary" />
      </div>
    </div>
  </div>
</template>
