<script setup lang="ts">
import { ref, watch } from 'vue'
import BaseButton from '@/shared/components/base/BaseButton.vue'
import BaseInput from '@/shared/components/base/BaseInput.vue'
import { formatPlainDate, parsePlainDate, type PlainDate } from '@/shared/core/dates'
import { CloseIcon } from '@/shared/icons'
import { formatDayMonth } from '../core/date-labels'
import { newHolidayError } from '../core/validation'

interface Props {
  /** The holidays that count for the search of `year`. */
  holidays: readonly PlainDate[]
  year: number
}

const { holidays, year } = defineProps<Props>()
const emit = defineEmits<{ add: [date: PlainDate]; remove: [date: PlainDate] }>()

// The date only enters the search on the button: the search is too slow to follow the typing.
const draft = ref('')
const error = ref<string>()
watch([draft, () => year], () => (error.value = undefined))

function add() {
  const date = parsePlainDate(draft.value)
  error.value = newHolidayError(date, holidays, year)

  if (date && !error.value) {
    emit('add', date)
    draft.value = ''
  }
}

const label = (date: PlainDate) => `${formatDayMonth(date)}/${date.year}`
</script>

<template>
  <div class="flex flex-col gap-2">
    <BaseInput
      v-model="draft"
      type="date"
      label="Feriado da minha cidade"
      :min="`${year}-01-01`"
      :max="`${year + 1}-12-31`"
      :error="error"
      @keydown.enter.prevent="add"
    />
    <BaseButton variant="secondary" @click="add">Adicionar data</BaseButton>
    <ul v-if="holidays.length" aria-label="Feriados adicionados" class="flex flex-wrap gap-1.5">
      <li v-for="date in holidays" :key="formatPlainDate(date)">
        <button
          type="button"
          :aria-label="`Remover o feriado de ${label(date)}`"
          class="flex min-h-11 items-center gap-1.5 rounded-[7px] border border-border bg-input px-2.5 text-xs font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:min-h-9"
          @click="emit('remove', date)"
        >
          {{ label(date) }}
          <CloseIcon aria-hidden="true" class="size-3.5 text-muted-foreground" />
        </button>
      </li>
    </ul>
  </div>
</template>
