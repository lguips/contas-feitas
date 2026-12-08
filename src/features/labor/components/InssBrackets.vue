<script setup lang="ts">
import BaseCard from '@/shared/components/base/BaseCard.vue'
import { formatBRL } from '@/shared/core/money'
import type { NetSalarySummary } from '../core/net-salary-summary'

interface Props {
  summary: NetSalarySummary
}

const { summary } = defineProps<Props>()
</script>

<template>
  <BaseCard role="region" aria-label="INSS faixa a faixa">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="font-sans text-[15px] font-semibold">INSS faixa a faixa</h2>
      <p
        v-if="summary.fallbackTableYear"
        class="rounded-full bg-sac-soft px-2.5 py-0.5 text-xs font-semibold text-sac-foreground"
      >
        tabelas de INSS e IR de {{ summary.fallbackTableYear }}
      </p>
    </div>
    <p>Cada alíquota vale só para a parte do bruto que cai dentro da faixa.</p>

    <!-- Not a BaseTable: three short columns that fit a phone, with a total at the foot. -->
    <table class="mt-2.5 w-full text-[13px] tabular-nums">
      <caption class="sr-only">
        Contribuição ao INSS por faixa
      </caption>
      <thead>
        <tr class="border-b text-xs text-muted-foreground">
          <th scope="col" class="pb-1.5 text-left font-semibold">Faixa</th>
          <th scope="col" class="pb-1.5 pl-2.5 text-right font-semibold">Alíquota</th>
          <th scope="col" class="pb-1.5 pl-2.5 text-right font-semibold">Contribuição</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in summary.inssRows" :key="row.range" class="border-b border-grid align-top">
          <th scope="row" class="py-2 text-left font-normal">
            {{ row.range }}
            <span class="block text-xs text-muted-foreground">{{ row.base }}</span>
          </th>
          <td class="py-2 pl-2.5 text-right">{{ row.rate }}</td>
          <td class="py-2 pl-2.5 text-right font-semibold whitespace-nowrap">
            {{ formatBRL(row.contributionCents) }}
          </td>
        </tr>
      </tbody>
      <tfoot class="text-[15px] font-bold">
        <tr>
          <th scope="row" colspan="2" class="pt-2 text-left">Total</th>
          <td class="pt-2 pl-2.5 text-right whitespace-nowrap">
            {{ formatBRL(summary.pay.inssCents) }}
          </td>
        </tr>
      </tfoot>
    </table>
    <p class="mt-2.5 text-xs text-muted-foreground">
      O que passa de {{ formatBRL(summary.inssCeilingCents) }}, o teto, não contribui.
    </p>
  </BaseCard>
</template>
