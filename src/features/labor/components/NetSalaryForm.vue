<script setup lang="ts">
import BaseSegmented from '@/shared/components/base/BaseSegmented.vue'
import MoneyInput from '@/shared/components/MoneyInput.vue'
import type { NetSalaryField, NetSalaryMode } from '../core/validation'
import CountInput from './CountInput.vue'

interface Props {
  errors?: Partial<Record<NetSalaryField, string>>
}

const { errors = {} } = defineProps<Props>()

const mode = defineModel<NetSalaryMode>('mode', { required: true })
const salaryCents = defineModel<number>('salaryCents', { required: true })
const targetNetCents = defineModel<number>('targetNetCents', { required: true })
const averageExtrasCents = defineModel<number>('averageExtrasCents', { required: true })
const dependents = defineModel<number>('dependents', { required: true })
const transitCostCents = defineModel<number>('transitCostCents', { required: true })
const alimonyCents = defineModel<number>('alimonyCents', { required: true })
const otherDeductionsCents = defineModel<number>('otherDeductionsCents', { required: true })

const MODES = [
  { value: 'fromGross', label: 'Tenho o bruto' },
  { value: 'fromNet', label: 'Quero um líquido' },
] as const
</script>

<template>
  <!-- There is nothing to submit: the result follows each keystroke. -->
  <form aria-label="Dados do salário" class="flex flex-col gap-4" @submit.prevent>
    <div class="flex flex-col gap-1.5">
      <p aria-hidden="true" class="text-sm font-medium text-muted-foreground">O que você sabe?</p>
      <BaseSegmented
        v-model="mode"
        label="O que você sabe?"
        :options="MODES"
        class="w-full *:flex-1"
      />
    </div>
    <MoneyInput
      v-if="mode === 'fromGross'"
      v-model="salaryCents"
      label="Salário bruto"
      :error="errors.salaryCents"
    />
    <MoneyInput
      v-else
      v-model="targetNetCents"
      label="Quanto quer receber"
      hint="Na conta, já com todos os descontos."
      :error="errors.targetNetCents"
    />
    <MoneyInput
      v-model="averageExtrasCents"
      label="Média de adicionais"
      hint="Horas extras, comissões, adicional noturno."
      :error="errors.averageExtrasCents"
    />
    <CountInput
      v-model="dependents"
      label="Dependentes"
      hint="Quem recebe pensão sua não conta aqui."
      :error="errors.dependents"
    />

    <h2 class="mt-1 border-t pt-4 font-sans text-[15px] font-semibold">Descontos</h2>
    <MoneyInput
      v-model="transitCostCents"
      label="Vale-transporte (custo no mês)"
      hint="Você paga até 6% do salário, nunca mais que o custo."
      :error="errors.transitCostCents"
    />
    <MoneyInput
      v-model="alimonyCents"
      label="Pensão alimentícia"
      hint="Só a fixada por decisão, acordo homologado ou escritura. Quem a recebe não conta como dependente."
      :error="errors.alimonyCents"
    />
    <MoneyInput
      v-model="otherDeductionsCents"
      label="Outros descontos"
      hint="Plano de saúde, vale-refeição… Não mudam INSS nem IR."
      :error="errors.otherDeductionsCents"
    />
  </form>
</template>
