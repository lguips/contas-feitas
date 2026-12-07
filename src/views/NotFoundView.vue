<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="flex flex-col items-start gap-5">
    <p class="text-muted-foreground">O endereço que você abriu não existe.</p>
    <RouterLink
      to="/"
      class="bg-primary text-primary-foreground focus-visible:outline-ring inline-flex h-12 items-center rounded-lg px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 lg:h-11"
    >
      Voltar para o início
    </RouterLink>
  </div>
</template>
