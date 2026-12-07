<script setup lang="ts" generic="T extends string">
import { useId } from 'vue'
import { Label } from '@/shared/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/shared/components/ui/native-select'

interface Props {
  label: string
  options: readonly { value: T; label: string }[]
}

const { label, options } = defineProps<Props>()
const model = defineModel<T>({ required: true })

const id = useId()

function onChange(value: unknown) {
  const option = options.find((candidate) => candidate.value === value)

  if (option) model.value = option.value
}
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <Label :for="id" class="text-muted-foreground">{{ label }}</Label>
    <!-- The phone's own picker: it beats any list drawn on the page. -->
    <NativeSelect
      :id="id"
      :model-value="model"
      class="w-full [&_select]:h-12 [&_select]:border-border [&_select]:bg-input [&_select]:px-3 [&_select]:text-base dark:[&_select]:bg-input md:[&_select]:text-sm lg:[&_select]:h-11"
      @update:model-value="onChange"
    >
      <NativeSelectOption v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label }}
      </NativeSelectOption>
    </NativeSelect>
  </div>
</template>
