<script setup lang="ts">
import type { ChartData, ChartOptions } from 'chart.js'
import { computed, ref, useId } from 'vue'
import { Bar } from 'vue-chartjs'
import BaseCard from '@/shared/components/base/BaseCard.vue'
import BaseSegmented from '@/shared/components/base/BaseSegmented.vue'
import { formatBRL } from '@/shared/core/money'
import { useChartTheme } from '../composables/useChartTheme'
import { buildInterestSplit, type SplitPeriod } from '../core/aggregate'
import type { Schedule } from '../core/types'

interface Props {
  price: Schedule
  sac: Schedule
}

const { price, sac } = defineProps<Props>()

type System = 'price' | 'sac'

const SYSTEM_OPTIONS: readonly { value: System; label: string }[] = [
  { value: 'price', label: 'Price' },
  { value: 'sac', label: 'SAC' },
]
const UNIT_WORDS = {
  month: { one: 'mês', title: 'Mês' },
  year: { one: 'ano', title: 'Ano' },
}

const system = ref<System>('price')
const systemLabel = computed(() => (system.value === 'price' ? 'Price' : 'SAC'))

const { colors, baseOptions } = useChartTheme()

const splits = computed(() => {
  const months = Math.max(price.months, sac.months)

  return { price: buildInterestSplit(price, months), sac: buildInterestSplit(sac, months) }
})
const split = computed(() => splits.value[system.value])
const words = computed(() => UNIT_WORDS[split.value.unit])

const chartData = computed<ChartData<'bar', number[], number>>(() => {
  const { periods } = split.value

  return {
    labels: periods.map(({ period }) => period),
    datasets: [
      // The first dataset is the bottom of the stack.
      {
        label: 'Amortização',
        data: periods.map(({ repaidCents }) => repaidCents),
        backgroundColor: colors.value.price,
      },
      {
        label: 'Juros',
        data: periods.map(({ interestCents }) => interestCents),
        backgroundColor: colors.value.interest,
        borderRadius: { topLeft: 3, topRight: 3 },
      },
    ],
  }
})

const chartOptions = computed<ChartOptions<'bar'>>(() => {
  const { scales, plugins, ...base } = baseOptions.value
  const { periods } = split.value
  const { one, title } = words.value
  const last = periods.length - 1
  // A few bars can all be named; with more, only the first, the middle and the last one.
  const labelled =
    periods.length <= 5 ? periods.map((_, index) => index) : [0, Math.floor(last / 2), last]
  // One scale for both systems, so switching between them compares bars of the same size.
  const highest = Math.max(
    ...[...splits.value.price.periods, ...splits.value.sac.periods].map(
      ({ interestCents, repaidCents }) => interestCents + repaidCents,
    ),
  )

  return {
    ...base,
    scales: {
      x: {
        ...scales.x,
        stacked: true,
        ticks: {
          ...scales.x.ticks,
          autoSkip: false,
          maxRotation: 0,
          callback: (value) =>
            labelled.includes(Number(value)) ? `${one} ${periods[Number(value)]?.period}` : '',
        },
      },
      // The amounts are in the tooltip and in the description.
      y: { stacked: true, display: false, beginAtZero: true, max: highest },
    },
    plugins: {
      ...plugins,
      // The legend is the HTML one under the chart.
      legend: { display: false },
      tooltip: {
        ...plugins.tooltip,
        callbacks: {
          title: ([item]) => `${title} ${item?.label ?? ''}`,
          label: (item) => `${item.dataset.label}: ${formatBRL(item.parsed.y ?? 0)}`,
        },
      },
    },
  }
})

/** What the drawing shows, in words, for who cannot see it: where it starts and where it ends. */
const description = computed(() => {
  const { periods } = split.value
  const { one } = words.value
  const sentence = ({ period, interestCents, repaidCents }: SplitPeriod) =>
    `No ${one} ${period}, ${formatBRL(interestCents)} de juros ` +
    `e ${formatBRL(repaidCents)} de amortização.`
  const ends = periods.length > 1 ? [periods[0], periods[periods.length - 1]] : periods

  return ends.flatMap((period) => (period ? [sentence(period)] : [])).join(' ')
})

const id = useId()
</script>

<template>
  <BaseCard role="region" :aria-labelledby="`${id}-title`" class="min-w-0">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 :id="`${id}-title`" class="font-sans text-[15px] font-semibold">
        Para onde vai o dinheiro
      </h2>
      <BaseSegmented v-model="system" label="Sistema do gráfico" :options="SYSTEM_OPTIONS" />
    </div>

    <!-- Chart.js takes its size from this box. -->
    <div class="relative h-48">
      <Bar
        :data="chartData"
        :options="chartOptions"
        :aria-label="`Gráfico de juros e amortização por ${words.one}, tabela ${systemLabel}`"
        :aria-describedby="`${id}-description`"
      />
    </div>
    <p :id="`${id}-description`" class="sr-only">{{ description }}</p>

    <ul aria-hidden="true" class="mt-2.5 flex gap-3.5 text-xs text-muted-foreground">
      <li class="flex items-center gap-1.5">
        <span class="size-2.5 rounded-[3px] bg-chart-interest" />Juros
      </li>
      <li class="flex items-center gap-1.5">
        <span class="size-2.5 rounded-[3px] bg-primary" />Amortização
      </li>
    </ul>
  </BaseCard>
</template>
