<script setup lang="ts">
import type { PlainDate } from '@/shared/core/dates'
import { formatBRL } from '@/shared/core/money'
import { formatWeekdayDate } from '../core/date-labels'

interface Props {
  netCents: number
  paymentDate: PlainDate
}

const { netCents, paymentDate } = defineProps<Props>()
</script>

<template>
  <section
    aria-label="Quanto você recebe"
    class="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-accent px-5.5 py-4.5 text-accent-foreground"
  >
    <div>
      <p>Você recebe antes de sair</p>
      <p class="text-3xl leading-tight font-bold tracking-tight tabular-nums lg:text-[34px]">
        {{ formatBRL(netCents) }}
      </p>
    </div>
    <p class="text-base font-semibold">até {{ formatWeekdayDate(paymentDate) }}</p>
  </section>
</template>
