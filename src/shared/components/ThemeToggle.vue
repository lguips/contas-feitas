<script setup lang="ts">
import { computed } from 'vue'
import BaseButton from '@/shared/components/base/BaseButton.vue'
import { useTheme } from '@/shared/composables/useTheme'
import { MoonIcon, SunIcon } from '@/shared/icons'

const { mode, isDark } = useTheme()

// The icon and the label say what the click does, not what is on screen.
const label = computed(() => (isDark.value ? 'Usar tema claro' : 'Usar tema escuro'))

// The app follows the system until the first click; from then on the choice is kept.
function toggle() {
  mode.value = isDark.value ? 'light' : 'dark'
}
</script>

<template>
  <BaseButton variant="ghost" class="w-12 px-0 lg:w-11" :aria-label="label" @click="toggle">
    <component :is="isDark ? SunIcon : MoonIcon" aria-hidden="true" class="size-5" />
  </BaseButton>
</template>
