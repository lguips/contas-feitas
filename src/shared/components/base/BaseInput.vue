<script setup lang="ts">
import { computed, useAttrs, useId } from 'vue'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'

interface Props {
  label: string
  error?: string
  /** Help text under the field. An error takes its place. */
  hint?: string
}

const { label, error, hint } = defineProps<Props>()
const model = defineModel<string>({ default: '' })

// `class` lays out the whole field; everything else (inputmode, placeholder, listeners…) is meant
// for the native input.
defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
const inputAttrs = computed(() =>
  Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'class')),
)

const id = useId()
const messageId = `${id}-message`
</script>

<template>
  <div class="flex flex-col gap-1.5" :class="$attrs.class">
    <Label :for="id" class="text-muted-foreground">{{ label }}</Label>
    <!--
      Our --input token is the field background; the border comes from --border. An invalid field
      only gets the ring while focused, or focus would not be visible on it.
    -->
    <div class="flex gap-2">
      <Input
        v-bind="inputAttrs"
        :id="id"
        :model-value="model"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error || hint ? messageId : undefined"
        class="h-12 min-w-0 flex-1 border-border bg-input px-3 aria-invalid:ring-0 aria-invalid:focus-visible:ring-3 dark:bg-input lg:h-11"
        @update:model-value="model = String($event)"
      />
      <!-- A control that belongs to the field, such as its unit. -->
      <slot name="addon" />
    </div>
    <p v-if="error" :id="messageId" class="text-xs text-destructive">{{ error }}</p>
    <p v-else-if="hint" :id="messageId" class="text-xs text-muted-foreground">{{ hint }}</p>
  </div>
</template>
