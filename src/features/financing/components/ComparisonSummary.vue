<script setup lang="ts">
import { computed, useId } from 'vue'
import BaseCard from '@/shared/components/base/BaseCard.vue'
import { formatBRL } from '@/shared/core/money'
import type { AmortizationSystem } from '../core/compare'
import { summarizeComparison, type ScheduleSummary } from '../core/summary'
import type { Schedule } from '../core/types'

interface Props {
  price: Schedule
  sac: Schedule
}

const { price, sac } = defineProps<Props>()

const overview = computed(() => summarizeComparison({ price, sac }))

const id = useId()

/** The sentence under the big number. It must stay true at rate 0, with one month or with extra. */
function describePayments(system: AmortizationSystem, summary: ScheduleSummary): string {
  const { firstPaymentCents, lastPaymentCents, months } = summary
  const last = formatBRL(lastPaymentCents)

  if (months === 1) return 'parcela única'
  if (system === 'price') {
    return firstPaymentCents === lastPaymentCents
      ? 'a mesma do 1º ao último mês'
      : `igual todo mês; só a última é de ${last}`
  }
  return lastPaymentCents < firstPaymentCents
    ? `cai mês a mês; a última é de ${last}`
    : `a última é de ${last}`
}

const cards = computed(() =>
  (
    [
      {
        system: 'price',
        title: 'Tabela Price',
        badge: 'parcela fixa',
        markerClass: 'bg-primary',
        badgeClass: 'bg-accent text-accent-foreground',
      },
      {
        system: 'sac',
        title: 'Tabela SAC',
        badge: 'parcela decrescente',
        markerClass: 'bg-chart-sac',
        badgeClass: 'bg-sac-soft text-sac-foreground',
      },
    ] as const
  ).map((card) => {
    const summary = overview.value[card.system]
    return { ...card, summary, description: describePayments(card.system, summary) }
  }),
)

const highlight = computed(() => {
  const { cheaperSystem, differenceCents, higherFirstPaymentCents } = overview.value

  if (!cheaperSystem) return { title: 'Price e SAC cobram os mesmos juros', detail: '' }

  const [inCheaper, thanOther] =
    cheaperSystem === 'sac' ? ['No SAC', 'na Price'] : ['Na Price', 'no SAC']

  return {
    title: `${inCheaper} você paga ${formatBRL(differenceCents)} a menos de juros`,
    detail: higherFirstPaymentCents
      ? `Em troca, a primeira parcela é ${formatBRL(higherFirstPaymentCents)} maior que ${thanOther}.`
      : '',
  }
})
</script>

<template>
  <section aria-label="Resumo Price e SAC" class="flex flex-col gap-4 lg:gap-5">
    <!-- Side by side when the column has room, whatever the screen width. -->
    <div class="grid grid-cols-[repeat(auto-fit,minmax(min(16rem,100%),1fr))] gap-4">
      <BaseCard
        v-for="card in cards"
        :key="card.system"
        role="article"
        :aria-labelledby="`${id}-${card.system}`"
      >
        <div class="mb-2.5 flex items-center gap-2">
          <span aria-hidden="true" class="size-2.5 rounded-[3px]" :class="card.markerClass" />
          <h2 :id="`${id}-${card.system}`" class="font-sans text-[15px] font-semibold">
            {{ card.title }}
          </h2>
          <span
            class="ml-auto rounded-full px-2 py-0.5 text-xs font-medium"
            :class="card.badgeClass"
          >
            {{ card.badge }}
          </span>
        </div>
        <p class="flex flex-wrap items-baseline gap-x-2 text-[28px] font-bold tracking-tight">
          {{ formatBRL(card.summary.firstPaymentCents) }}
          <span class="text-sm font-medium tracking-normal whitespace-nowrap text-muted-foreground">
            1ª parcela
          </span>
        </p>
        <p class="mb-3.5 text-[13px] text-muted-foreground">{{ card.description }}</p>
        <dl class="mt-auto grid grid-cols-[1fr_auto] gap-y-1.5 text-[13px]">
          <dt class="text-muted-foreground">Total de juros</dt>
          <dd class="font-semibold">{{ formatBRL(card.summary.totalInterestCents) }}</dd>
          <dt class="text-muted-foreground">Total pago</dt>
          <dd class="font-semibold">{{ formatBRL(card.summary.totalPaidCents) }}</dd>
        </dl>
      </BaseCard>
    </div>

    <div class="rounded-xl bg-accent px-5 py-4 text-accent-foreground">
      <p class="text-lg font-bold">{{ highlight.title }}</p>
      <p v-if="highlight.detail" class="mt-0.5">{{ highlight.detail }}</p>
    </div>
  </section>
</template>
