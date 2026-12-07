<script setup lang="ts">
import type { ChartData, ChartOptions } from 'chart.js'
import { computed, useId } from 'vue'
import { Line } from 'vue-chartjs'
import BaseCard from '@/shared/components/base/BaseCard.vue'
import { formatBRL, formatCompactReais } from '@/shared/core/money'
import { useChartTheme } from '../composables/useChartTheme'
import { buildBalanceOverTime, termAxis } from '../core/balance'
import { formatTerm } from '../core/term'
import type { Schedule } from '../core/types'

interface Props {
  price: Schedule
  sac: Schedule
}

const { price, sac } = defineProps<Props>()

const { colors, baseOptions } = useChartTheme()
const balance = computed(() => buildBalanceOverTime({ price, sac }))

const chartData = computed<ChartData<'line'>>(() => ({
  datasets: (
    [
      ['Price', balance.value.priceCents, colors.value.price],
      ['SAC', balance.value.sacCents, colors.value.sac],
    ] as const
  ).map(([label, balances, color]) => ({
    label,
    data: balances.map((cents, month) => ({ x: month, y: cents })),
    borderColor: color,
    backgroundColor: color,
    borderWidth: 2.5,
    // Hundreds of points: they only show under the pointer.
    pointRadius: 0,
    pointHoverRadius: 4,
  })),
}))

const chartOptions = computed<ChartOptions<'line'>>(() => {
  const { scales, plugins, ...base } = baseOptions.value
  const { months } = balance.value
  const { unit, stepMonths } = termAxis(months)
  const lastMark = months - (months % stepMonths)

  /** Only round marks get a label, and the last one says the unit: "0, 5, … 30 anos". */
  function labelMonth(value: string | number): string {
    const month = Number(value)
    if (month % stepMonths !== 0) return ''
    if (month !== lastMark) return String(unit === 'years' ? month / 12 : month)
    return unit === 'years' ? formatTerm(month) : `${month} ${month === 1 ? 'mês' : 'meses'}`
  }

  return {
    ...base,
    scales: {
      x: {
        ...scales.x,
        type: 'linear',
        min: 0,
        max: months,
        ticks: { ...scales.x.ticks, stepSize: stepMonths, maxRotation: 0, callback: labelMonth },
      },
      y: {
        ...scales.y,
        beginAtZero: true,
        ticks: {
          ...scales.y.ticks,
          maxTicksLimit: 5,
          callback: (value) => formatCompactReais(Number(value)),
        },
      },
    },
    plugins: {
      ...plugins,
      // The legend is the HTML one in the card header.
      legend: { display: false },
      tooltip: {
        ...plugins.tooltip,
        callbacks: {
          title: ([item]) => `Mês ${item?.parsed.x ?? 0}`,
          label: (item) => `${item.dataset.label}: ${formatBRL(item.parsed.y ?? 0)}`,
        },
      },
    },
  }
})

/** What the drawing shows, in words, for who cannot see it. */
const description = computed(() => {
  const { principalCents, priceCents, sacCents, months } = balance.value
  const halfway = Math.floor(months / 2)
  const sentences = [
    `A dívida começa em ${formatBRL(principalCents)}.`,
    `A Price quita em ${formatTerm(price.months)}; o SAC, em ${formatTerm(sac.months)}.`,
  ]

  if (halfway > 0) {
    sentences.push(
      `Depois de ${formatTerm(halfway)}, faltam ${formatBRL(priceCents[halfway] ?? 0)} na Price ` +
        `e ${formatBRL(sacCents[halfway] ?? 0)} no SAC.`,
    )
  }

  return sentences.join(' ')
})

const id = useId()
</script>

<template>
  <BaseCard role="region" :aria-labelledby="`${id}-title`" class="min-w-0">
    <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
      <h2 :id="`${id}-title`" class="font-sans text-[15px] font-semibold">Saldo devedor</h2>
      <ul aria-hidden="true" class="flex gap-3.5 text-xs text-muted-foreground">
        <li class="flex items-center gap-1.5">
          <span class="h-[3px] w-3.5 rounded-full bg-primary" />Price
        </li>
        <li class="flex items-center gap-1.5">
          <span class="h-[3px] w-3.5 rounded-full bg-chart-sac" />SAC
        </li>
      </ul>
    </div>

    <!-- Chart.js takes its size from this box. -->
    <div class="relative h-60">
      <Line
        :data="chartData"
        :options="chartOptions"
        aria-label="Gráfico do saldo devedor ao longo do tempo, Price e SAC"
        :aria-describedby="`${id}-description`"
      />
    </div>
    <p :id="`${id}-description`" class="sr-only">{{ description }}</p>
  </BaseCard>
</template>
