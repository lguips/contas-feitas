<script setup lang="ts">
import { CheckIcon } from '@/shared/icons'
</script>

<template>
  <div class="flex items-center gap-2.5">
    <span
      class="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-[9px]"
    >
      <CheckIcon aria-hidden="true" class="size-4.5" :stroke-width="2.6" />
    </span>
    <span class="font-heading text-[17px] font-bold tracking-tight">Contas Feitas</span>
  </div>
</template>
