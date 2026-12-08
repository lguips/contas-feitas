<script setup lang="ts">
import { computed } from 'vue'
import BaseCard from '@/shared/components/base/BaseCard.vue'
import { formatBRL } from '@/shared/core/money'
import type { NetSalarySummary } from '../core/net-salary-summary'

interface Props {
  summary: NetSalarySummary
}

const { summary } = defineProps<Props>()

// The destinations of the gross amount, which add up to it. The empty ones are left out.
const parts = computed(() => {
  const { netCents, inssCents, irrf, transitCents, alimonyCents, otherDeductionsCents } =
    summary.pay

  return [
    { label: 'Líquido', cents: netCents, color: 'bg-primary' },
    { label: 'INSS', cents: inssCents, color: 'bg-sac-foreground' },
    { label: 'IR', cents: irrf.taxCents, color: 'bg-muted-foreground' },
    {
      label: 'Transporte, pensão e outros',
      cents: transitCents + alimonyCents + otherDeductionsCents,
      color: 'bg-chart-interest',
    },
  ].filter((part) => part.cents > 0)
})

const barText = computed(() => {
  const list = parts.value.map((part) => `${part.label} ${formatBRL(part.cents)}`).join(', ')

  return `De ${formatBRL(summary.pay.grossCents)}: ${list}`
})

const deduction = (cents: number) => (cents === 0 ? formatBRL(0) : `− ${formatBRL(cents)}`)

interface Row {
  term: string
  value: string
  note?: string | null
  /** An amount that comes in, not one that goes out. */
  strong?: boolean
}

const rows = computed<Row[]>(() => {
  const { pay, salaryCents, averageExtrasCents, transitNote } = summary
  const income: Row[] =
    averageExtrasCents > 0
      ? [
          { term: 'Salário', value: formatBRL(salaryCents) },
          { term: 'Média de adicionais', value: formatBRL(averageExtrasCents) },
        ]
      : []

  return [
    ...income,
    { term: 'Bruto', value: formatBRL(pay.grossCents), strong: true },
    { term: 'INSS', value: deduction(pay.inssCents) },
    { term: 'Imposto de renda', value: deduction(pay.irrf.taxCents) },
    ...(transitNote
      ? [{ term: 'Vale-transporte', value: deduction(pay.transitCents), note: transitNote }]
      : []),
    ...(pay.alimonyCents > 0
      ? [{ term: 'Pensão alimentícia', value: deduction(pay.alimonyCents) }]
      : []),
    ...(pay.otherDeductionsCents > 0
      ? [{ term: 'Outros descontos', value: deduction(pay.otherDeductionsCents) }]
      : []),
  ]
})
</script>

<template>
  <BaseCard role="region" aria-label="Para onde vai o bruto">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="font-sans text-[15px] font-semibold">Para onde vai o bruto</h2>
      <p class="rounded-full bg-sac-soft px-2.5 py-0.5 text-xs font-semibold text-sac-foreground">
        descontos: {{ summary.deductionsShare }} do bruto
      </p>
    </div>

    <div role="img" :aria-label="barText" class="flex h-5.5 gap-0.5 overflow-hidden rounded-[7px]">
      <span
        v-for="part in parts"
        :key="part.label"
        class="basis-0"
        :class="part.color"
        :style="{ flexGrow: part.cents }"
      />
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
        <dt :class="row.strong ? 'font-semibold' : 'text-muted-foreground'">
          {{ row.term }}
          <span v-if="row.note" class="block text-xs font-normal">{{ row.note }}</span>
        </dt>
        <dd class="pl-3 text-right font-semibold whitespace-nowrap">{{ row.value }}</dd>
      </template>
      <dt class="mt-0.5 border-t pt-2 text-[15px] font-bold">Líquido</dt>
      <dd class="mt-0.5 border-t pt-2 pl-3 text-right text-[15px] font-bold whitespace-nowrap">
        {{ formatBRL(summary.pay.netCents) }}
      </dd>
    </dl>
  </BaseCard>
</template>
