<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import BaseCard from '@/shared/components/base/BaseCard.vue'
import BaseTable from '@/shared/components/base/BaseTable.vue'
import BaseTabs from '@/shared/components/base/BaseTabs.vue'
import { formatAmount } from '@/shared/core/money'
import type { AmortizationSystem } from '../core/compare'
import type { Schedule } from '../core/types'

interface Props {
  price: Schedule
  sac: Schedule
}

const { price, sac } = defineProps<Props>()

const TABS: readonly { value: AmortizationSystem; label: string }[] = [
  { value: 'price', label: 'Price' },
  { value: 'sac', label: 'SAC' },
]
const COLUMNS = [
  { key: 'month', label: 'Mês' },
  { key: 'payment', label: 'Parcela', strong: true },
  { key: 'interest', label: 'Juros' },
  { key: 'amortization', label: 'Amortização' },
  { key: 'extra', label: 'Extra' },
  { key: 'balance', label: 'Saldo devedor' },
] as const

const system = ref<AmortizationSystem>('price')

function toRows({ installments }: Schedule) {
  return installments.map((installment) => ({
    month: String(installment.month),
    payment: formatAmount(installment.paymentCents),
    interest: formatAmount(installment.interestCents),
    amortization: formatAmount(installment.amortizationCents),
    extra: formatAmount(installment.extraCents),
    balance: formatAmount(installment.balanceCents),
  }))
}

// Only the open tab is on screen, so only its rows are written out.
const rows = computed(() => toRows(system.value === 'price' ? price : sac))

const id = useId()
</script>

<template>
  <BaseCard role="region" :aria-labelledby="`${id}-title`" class="min-w-0">
    <BaseTabs v-model="system" label="Sistema da tabela" :tabs="TABS">
      <template #heading>
        <h2 :id="`${id}-title`" class="font-sans text-[15px] font-semibold">Parcelas</h2>
      </template>
      <template v-for="tab in TABS" :key="tab.value" #[tab.value]>
        <BaseTable
          :label="`Parcelas da tabela ${tab.label}, em reais`"
          :columns="COLUMNS"
          :rows="rows"
        />
      </template>
    </BaseTabs>
  </BaseCard>
</template>
