<script setup lang="ts">
import { computed } from 'vue'
import BaseCard from '@/shared/components/base/BaseCard.vue'
import { MONTH_NAMES } from '@/shared/core/calendar'
import type { PlainDate } from '@/shared/core/dates'
import { formatBRL } from '@/shared/core/money'
import { formatDayMonth } from '../core/date-labels'
import type { VacationPay } from '../core/vacation-pay'

interface Props {
  pay: VacationPay
  /** Deadline of the vacation pay. */
  paymentDate: PlainDate
  /** Days of rest in this period. */
  days: number
  soldDays: number
  /** Set when a year without its own tax tables borrowed the ones of this year. */
  fallbackTableYear: number | null
}

const { pay, paymentDate, days, soldDays, fallbackTableYear } = defineProps<Props>()

const deduction = (cents: number) => (cents === 0 ? formatBRL(0) : `− ${formatBRL(cents)}`)

const steps = computed(() => {
  const { receipt, paychecks } = pay

  const receiptRows = [
    { term: `Férias (${days} dias)`, value: formatBRL(receipt.vacationCents) },
    { term: '1/3 de férias', value: formatBRL(receipt.vacationThirdCents) },
    ...(soldDays > 0
      ? [
          { term: `Abono (${soldDays} dias vendidos)`, value: formatBRL(receipt.soldDaysCents) },
          { term: '1/3 do abono', value: formatBRL(receipt.soldThirdCents) },
        ]
      : []),
    ...(receipt.thirteenthAdvanceCents > 0
      ? [{ term: '1ª parcela do 13º', value: formatBRL(receipt.thirteenthAdvanceCents) }]
      : []),
    { term: 'INSS', value: deduction(receipt.inssCents) },
    { term: 'Imposto de renda', value: deduction(receipt.irrfCents) },
  ]

  return [
    {
      title: `Até ${formatDayMonth(paymentDate)} · pagamento das férias`,
      rows: receiptRows,
      netCents: receipt.netCents,
    },
    ...paychecks.map((check) => {
      const month = MONTH_NAMES[check.month - 1]!.toLowerCase()
      const worked = check.workedDays > 0 ? 'só os dias trabalhados' : 'nenhum dia trabalhado'

      return {
        title: `Salário de ${month} · ${worked}`,
        rows: [
          {
            term: `Salário (${check.workedDays} de ${check.workedDays + check.vacationDays} dias)`,
            value: formatBRL(check.salaryCents),
          },
          { term: 'INSS', value: deduction(check.inssCents) },
          { term: 'Imposto de renda', value: deduction(check.irrfCents) },
        ],
        netCents: check.netCents,
      }
    }),
  ]
})
</script>

<template>
  <BaseCard role="region" aria-label="Linha do tempo do dinheiro">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="font-sans text-[15px] font-semibold">Linha do tempo do dinheiro</h2>
      <p
        v-if="fallbackTableYear"
        class="rounded-full bg-sac-soft px-2.5 py-0.5 text-xs font-semibold text-sac-foreground"
      >
        tabelas de INSS e IR de {{ fallbackTableYear }}
      </p>
    </div>

    <ol class="flex flex-col">
      <li
        v-for="(step, index) in steps"
        :key="step.title"
        class="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3"
      >
        <!-- A filled dot for the money paid ahead, a hollow one for each salary after it. -->
        <div aria-hidden="true" class="flex flex-col items-center">
          <span
            class="mt-1 size-3.5 shrink-0 rounded-full"
            :class="index === 0 ? 'bg-primary' : 'border-3 border-primary'"
          />
          <span v-if="index < steps.length - 1" class="w-0.5 flex-1 bg-border" />
        </div>
        <div :class="index < steps.length - 1 && 'pb-5'">
          <h3 class="mb-2 font-sans text-sm font-bold">{{ step.title }}</h3>
          <dl class="grid grid-cols-[1fr_auto] gap-y-1.5 text-[13px] tabular-nums">
            <template v-for="row in step.rows" :key="row.term">
              <dt class="text-muted-foreground">{{ row.term }}</dt>
              <dd class="pl-3 text-right font-semibold whitespace-nowrap">{{ row.value }}</dd>
            </template>
            <dt class="mt-0.5 border-t pt-2 text-[15px] font-bold">Você recebe</dt>
            <dd
              class="mt-0.5 border-t pt-2 pl-3 text-right text-[15px] font-bold whitespace-nowrap"
            >
              {{ formatBRL(step.netCents) }}
            </dd>
          </dl>
        </div>
      </li>
    </ol>

    <!-- The most common surprise: the salary after the vacation comes smaller. -->
    <p class="mt-3 rounded-lg bg-sac-soft px-3.5 py-2.5 text-[13px] text-sac-foreground">
      O salário do mês vem menor porque os {{ days }} dias de férias já foram pagos antes, até
      {{ formatDayMonth(paymentDate) }}. A média de adicionais não entra nesse salário.
    </p>
  </BaseCard>
</template>
