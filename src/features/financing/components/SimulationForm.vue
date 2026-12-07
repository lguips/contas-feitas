<script setup lang="ts">
import MoneyInput from '@/shared/components/MoneyInput.vue'
import type { RateUnit } from '../core/types'
import type { SimulationField } from '../core/validation'
import RateInput from './RateInput.vue'
import TermInput from './TermInput.vue'

interface Props {
  errors?: Partial<Record<SimulationField, string>>
}

const { errors = {} } = defineProps<Props>()

const principalCents = defineModel<number>('principalCents', { required: true })
const rate = defineModel<number>('rate', { required: true })
const rateUnit = defineModel<RateUnit>('rateUnit', { required: true })
const months = defineModel<number>('months', { required: true })
const extraMonthlyCents = defineModel<number>('extraMonthlyCents', { required: true })
</script>

<template>
  <!-- There is nothing to submit: the result follows each keystroke. -->
  <form aria-label="Dados do financiamento" class="flex flex-col gap-4" @submit.prevent>
    <MoneyInput v-model="principalCents" label="Valor financiado" :error="errors.principalCents" />
    <RateInput v-model="rate" v-model:unit="rateUnit" :error="errors.rate" />
    <TermInput v-model="months" :error="errors.months" />
    <!-- The loan above; what is paid on top of it below. -->
    <hr class="border-border" />
    <MoneyInput
      v-model="extraMonthlyCents"
      label="Amortização extra por mês (opcional)"
      hint="Abate direto do saldo, junto com a parcela, e encurta o prazo."
      :error="errors.extraMonthlyCents"
    />
  </form>
</template>
