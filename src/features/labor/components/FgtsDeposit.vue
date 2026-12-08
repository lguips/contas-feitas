<script setup lang="ts">
import { formatBRL } from '@/shared/core/money'

interface Props {
  amountCents: number
}

const { amountCents } = defineProps<Props>()
</script>

<template>
  <!-- Dashed and outside the cards: it is not one of the deductions. -->
  <section
    aria-label="FGTS do mês"
    class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-[14px] border border-dashed border-muted-foreground px-4 py-3.5 lg:px-5"
  >
    <div class="flex-[1_1_16rem]">
      <h2 class="font-sans text-[15px] font-semibold">FGTS do mês: não é desconto</h2>
      <p class="text-xs text-muted-foreground">
        O empregador deposita 8% do bruto na sua conta do FGTS. Não sai do salário nem entra no
        líquido.
      </p>
    </div>
    <p class="text-xl font-bold tabular-nums">{{ formatBRL(amountCents) }}</p>
  </section>
</template>
