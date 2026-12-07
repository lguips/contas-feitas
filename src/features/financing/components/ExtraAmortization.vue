<script setup lang="ts">
import { computed, useId } from 'vue'
import BaseCard from '@/shared/components/base/BaseCard.vue'
import { formatBRL } from '@/shared/core/money'
import type { ExtraEffect, SystemExtraEffect } from '../core/extra'
import { formatMonths, formatTerm } from '../core/term'

interface Props {
  effect: ExtraEffect
}

const { effect } = defineProps<Props>()

/** The words must stay true when the extra saves nothing: no interest, or a one-month loan. */
function describe({ months, interestCents, payoffMonths }: SystemExtraEffect) {
  const saved = interestCents > 0 ? `economiza ${formatBRL(interestCents)} em juros` : null

  return {
    headline: months > 0 ? `${formatMonths(months)} a menos` : 'Mesmo prazo',
    detail: `quita em ${formatTerm(payoffMonths)} · ${saved ?? 'os juros não mudam'}`,
  }
}

const systems = computed(() => [
  { label: 'Price', ...describe(effect.price) },
  { label: 'SAC', ...describe(effect.sac) },
])

const id = useId()
</script>

<template>
  <BaseCard role="region" :aria-labelledby="`${id}-title`">
    <h2 :id="`${id}-title`" class="mb-3.5 font-sans text-[15px] font-semibold">
      Com {{ formatBRL(effect.extraMonthlyCents) }} extras por mês
    </h2>
    <div class="grid grid-cols-[repeat(auto-fit,minmax(min(15rem,100%),1fr))] gap-3">
      <div v-for="system in systems" :key="system.label" class="rounded-lg border p-3.5">
        <h3 class="mb-1.5 font-sans text-[13px] text-muted-foreground">{{ system.label }}</h3>
        <p class="text-xl font-bold">{{ system.headline }}</p>
        <p class="mt-0.5 text-muted-foreground">{{ system.detail }}</p>
      </div>
    </div>
  </BaseCard>
</template>
