<script setup lang="ts">
import { computed } from 'vue'
import { Button } from '@/shared/components/ui/button'

interface Props {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'sm' | 'md'
  type?: 'button' | 'submit'
}

const { variant = 'primary', size = 'md', type = 'button' } = defineProps<Props>()

// Our API on one side, shadcn-vue on the other: only this file knows both.
const libVariant = computed(
  () => ({ primary: 'default', secondary: 'secondary', ghost: 'ghost' }) as const,
)
const libSize = computed(() => ({ sm: 'sm', md: 'default' }) as const)

// Touch targets from the mockup: 48px on phones, 44px on desktop.
const sizeClass = computed(() => ({ sm: '', md: 'h-12 px-4 lg:h-11' })[size])

// The library's half transparent ring has too little contrast around a filled button.
const focusClass = computed(() =>
  variant === 'primary'
    ? 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
    : '',
)
</script>

<template>
  <Button
    :variant="libVariant[variant]"
    :size="libSize[size]"
    :type="type"
    :class="[sizeClass, focusClass]"
  >
    <slot />
  </Button>
</template>
