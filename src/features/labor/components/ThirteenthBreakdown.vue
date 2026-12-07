<script setup lang="ts">
import { computed } from 'vue'
import BaseCard from '@/shared/components/base/BaseCard.vue'
import { formatBRL } from '@/shared/core/money'
import type { ThirteenthSummary } from '../core/thirteenth-summary'

interface Props {
  summary: ThirteenthSummary
}

const { summary } = defineProps<Props>()

// The four destinations of the gross amount, which add up to it.
const parts = computed(() => {
  const { firstInstallment, secondInstallment } = summary.pay

  return [
    { label: '1ª parcela', cents: firstInstallment.amountCents, color: 'bg-primary' },
    { label: '2ª parcela', cents: secondInstallment.netCents, color: 'bg-accent-foreground' },
    { label: 'INSS', cents: secondInstallment.inssCents, color: 'bg-sac-foreground' },
    { label: 'IR', cents: secondInstallment.irrfCents, color: 'bg-muted-foreground' },
  ]
})

const barText = computed(() => {
  const list = parts.value.map((part) => `${part.label} ${formatBRL(part.cents)}`).join(', ')

  return `De ${formatBRL(summary.pay.grossCents)}: ${list}`
})

const deduction = (cents: number) => (cents === 0 ? formatBRL(0) : `− ${formatBRL(cents)}`)

const rows = computed(() => {
  const { pay, monthlyCents } = summary

  return [
    {
      term: `13º bruto (${pay.months}/12 de ${formatBRL(monthlyCents)})`,
      value: formatBRL(pay.grossCents),
    },
    { term: '1ª parcela', value: deduction(pay.firstInstallment.amountCents) },
    { term: 'INSS sobre o 13º inteiro', value: deduction(pay.secondInstallment.inssCents) },
    {
      term: 'Imposto de renda sobre o 13º inteiro',
      value: deduction(pay.secondInstallment.irrfCents),
    },
  ]
})
</script>

<template>
  <BaseCard role="region" aria-label="Por que a 2ª parcela é menor">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="font-sans text-[15px] font-semibold">Por que a 2ª parcela vem menor</h2>
      <p
        v-if="summary.fallbackTableYear"
        class="rounded-full bg-sac-soft px-2.5 py-0.5 text-xs font-semibold text-sac-foreground"
      >
        tabelas de INSS e IR de {{ summary.fallbackTableYear }}
      </p>
    </div>
    <p class="mb-2.5">O INSS e o IR do <strong>13º inteiro</strong> saem todos dela.</p>

    <div role="img" :aria-label="barText" class="flex h-5.5 gap-0.5 overflow-hidden rounded-[7px]">
      <!-- Each slice grows with its amount; an empty one is left out, gap included. -->
      <template v-for="part in parts" :key="part.label">
        <span
          v-if="part.cents > 0"
          class="basis-0"
          :class="part.color"
          :style="{ flexGrow: part.cents }"
        />
      </template>
    </div>
    <ul aria-hidden="true" class="mt-3 mb-3.5 flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs">
      <li
        v-for="part in parts"
        :key="part.label"
        class="flex items-center gap-1.5 text-muted-foreground"
      >
        <span class="size-3 rounded-[4px]" :class="part.color" />
        {{ part.label }}
      </li>
    </ul>

    <dl class="grid grid-cols-[1fr_auto] gap-y-1.5 text-[13px] tabular-nums">
      <template v-for="row in rows" :key="row.term">
        <dt class="text-muted-foreground">{{ row.term }}</dt>
        <dd class="pl-3 text-right font-semibold whitespace-nowrap">{{ row.value }}</dd>
      </template>
      <dt class="mt-0.5 border-t pt-2 text-[15px] font-bold">2ª parcela</dt>
      <dd class="mt-0.5 border-t pt-2 pl-3 text-right text-[15px] font-bold whitespace-nowrap">
        {{ formatBRL(summary.pay.secondInstallment.netCents) }}
      </dd>
    </dl>
  </BaseCard>
</template>
