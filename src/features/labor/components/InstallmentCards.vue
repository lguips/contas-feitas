<script setup lang="ts">
import { computed } from 'vue'
import BaseCard from '@/shared/components/base/BaseCard.vue'
import { formatBRL } from '@/shared/core/money'
import type { ThirteenthSummary } from '../core/thirteenth-summary'

interface Props {
  summary: ThirteenthSummary
}

const { summary } = defineProps<Props>()

const installments = computed(() => [
  {
    title: '1ª parcela',
    badge: 'sem descontos',
    badgeClass: 'bg-accent text-accent-foreground',
    amountCents: summary.pay.firstInstallment.amountCents,
    ...summary.first,
  },
  {
    title: '2ª parcela',
    badge: 'com INSS e IR',
    badgeClass: 'bg-sac-soft text-sac-foreground',
    amountCents: summary.pay.secondInstallment.netCents,
    ...summary.second,
  },
])
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-2">
    <BaseCard
      v-for="installment in installments"
      :key="installment.title"
      role="region"
      :aria-label="installment.title"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-sans text-[15px] font-semibold">{{ installment.title }}</h2>
        <p class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="installment.badgeClass">
          {{ installment.badge }}
        </p>
      </div>
      <p class="mt-2 text-[28px] font-bold tracking-tight tabular-nums">
        {{ formatBRL(installment.amountCents) }}
      </p>
      <p class="font-semibold">{{ installment.when }}</p>
      <p v-if="installment.note" class="text-xs text-muted-foreground">{{ installment.note }}</p>
    </BaseCard>
  </div>
</template>
