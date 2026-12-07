<script setup lang="ts">
import type { Component } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRightIcon } from '@/shared/icons'

interface Props {
  to: string
  title: string
  description: string
  /** Component from @/shared/icons */
  icon: Component
}

const { to, title, description, icon } = defineProps<Props>()
</script>

<template>
  <!-- The link is only the title, so a screen reader hears a short name. Its ::after covers the
       card, so the whole card is clickable. -->
  <article
    class="bg-card hover:border-primary has-focus-visible:border-ring has-focus-visible:ring-ring/50 relative flex flex-col gap-2.5 rounded-xl border p-6 transition-colors has-focus-visible:ring-3"
  >
    <span class="bg-accent text-accent-foreground grid size-11 place-items-center rounded-xl">
      <component :is="icon" aria-hidden="true" class="size-5.5" />
    </span>
    <h3 class="mt-1 text-xl font-bold tracking-tight">
      <RouterLink :to="to" class="outline-none after:absolute after:inset-0">
        {{ title }}
      </RouterLink>
    </h3>
    <p class="text-muted-foreground">{{ description }}</p>
    <span
      aria-hidden="true"
      class="text-primary mt-auto flex items-center gap-1.5 pt-2 font-semibold"
    >
      Abrir
      <ArrowRightIcon class="size-4" />
    </span>
  </article>
</template>
