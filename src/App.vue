<script setup lang="ts">
import { RouterView } from 'vue-router'
import ThemeToggle from '@/shared/components/ThemeToggle.vue'
</script>

<template>
  <header class="flex justify-end p-4">
    <ThemeToggle />
  </header>
  <RouterView />
</template>
