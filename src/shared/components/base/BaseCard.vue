<script setup lang="ts">
import { Card } from '@/shared/components/ui/card'

// Only the surface: the title and the layout inside belong to whoever uses it. The mockup draws a
// real border (the library uses a ring) and cards must not clip focus rings.
</script>

<template>
  <Card class="gap-0 overflow-visible border px-5 py-4.5 ring-0">
    <slot />
  </Card>
</template>
