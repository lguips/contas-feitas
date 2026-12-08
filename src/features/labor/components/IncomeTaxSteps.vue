<script setup lang="ts">
import { computed } from 'vue'
import BaseCard from '@/shared/components/base/BaseCard.vue'
import { formatBRL } from '@/shared/core/money'
import type { NetSalarySummary } from '../core/net-salary-summary'

interface Props {
  summary: NetSalarySummary
}

const { summary } = defineProps<Props>()

const deduction = (cents: number) => (cents === 0 ? formatBRL(0) : `− ${formatBRL(cents)}`)

interface Row {
  term: string
  value: string
  note?: string
  /** A subtotal the next rows start from. */
  strong?: boolean
}

const rows = computed<Row[]>(() => {
  const { grossCents, irrf } = summary.pay
  const { deduction: used, tableTaxNote, waivedCents } = summary.irrf

  return [
    { term: 'Rendimento (o bruto)', value: formatBRL(grossCents), strong: true },
    { term: used.label, value: deduction(used.cents), note: used.note },
    { term: 'Base de cálculo', value: formatBRL(irrf.baseCents), strong: true },
    { term: 'Imposto da tabela', value: formatBRL(irrf.tableTaxCents), note: tableTaxNote },
    { term: 'Redução da Lei 15.270/2025', value: deduction(irrf.reductionCents) },
    ...(waivedCents > 0
      ? [{ term: 'Imposto de até R$ 10,00 não é retido', value: deduction(waivedCents) }]
      : []),
  ]
})
</script>

<template>
  <BaseCard role="region" aria-label="Imposto de renda">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="font-sans text-[15px] font-semibold">Imposto de renda</h2>
      <p class="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
        alíquota efetiva {{ summary.irrf.effectiveRate }}
      </p>
    </div>

    <dl class="grid grid-cols-[1fr_auto] gap-y-1.5 text-[13px] tabular-nums">
      <template v-for="row in rows" :key="row.term">
        <dt :class="row.strong ? 'font-semibold' : 'text-muted-foreground'">
          {{ row.term }}
          <span v-if="row.note" class="block text-xs font-normal">{{ row.note }}</span>
        </dt>
        <dd class="pl-3 text-right font-semibold whitespace-nowrap">{{ row.value }}</dd>
      </template>
      <dt class="mt-0.5 border-t pt-2 text-[15px] font-bold">IR descontado</dt>
      <dd class="mt-0.5 border-t pt-2 pl-3 text-right text-[15px] font-bold whitespace-nowrap">
        {{ formatBRL(summary.pay.irrf.taxCents) }}
      </dd>
    </dl>

    <div class="mt-4 border-t pt-3.5 text-[13px]">
      <h3 class="font-sans text-sm font-bold">Como funciona a redução de 2026</h3>
      <ul class="my-2 grid gap-1.5 sm:grid-cols-3">
        <li
          v-for="zone in summary.irrf.zones"
          :key="zone.title"
          :aria-current="zone.isCurrent || undefined"
          class="rounded-[10px] border px-2.5 py-2 text-xs"
          :class="
            zone.isCurrent
              ? 'border-primary bg-accent text-accent-foreground'
              : 'text-muted-foreground'
          "
        >
          <strong class="block text-[13px]" :class="!zone.isCurrent && 'text-foreground'">
            {{ zone.title }}
          </strong>
          {{ zone.text }}
          <span v-if="zone.isCurrent" class="mt-1 block font-bold">é o seu caso</span>
        </li>
      </ul>
      <p>{{ summary.irrf.reductionText }}</p>
      <p class="mt-1">{{ summary.irrf.effectiveText }}</p>
    </div>
  </BaseCard>
</template>
