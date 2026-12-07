<script setup lang="ts">
import { formatBRL } from '@/shared/core/money'

interface Props {
  /** What the amount is. */
  label: string
  amountCents: number
  /** What completes the amount: until when, or for how long. */
  aside: string
}

const { label, amountCents, aside } = defineProps<Props>()
</script>

<template>
  <section
    aria-label="Quanto você recebe"
    class="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-accent px-5.5 py-4.5 text-accent-foreground"
  >
    <div>
      <p>{{ label }}</p>
      <p class="text-3xl leading-tight font-bold tracking-tight tabular-nums lg:text-[34px]">
        {{ formatBRL(amountCents) }}
      </p>
    </div>
    <p class="text-base font-semibold">{{ aside }}</p>
  </section>
</template>
