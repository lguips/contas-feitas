<script setup lang="ts">
import { toolRoutes } from '@/router/routes'
import ToolCard from '@/shared/components/ToolCard.vue'
</script>

<template>
  <div class="mx-auto flex max-w-[65rem] flex-col gap-9 lg:pt-4">
    <section class="max-w-2xl">
      <h1
        tabindex="-1"
        class="text-[34px] leading-[1.05] font-bold tracking-tight outline-none lg:text-5xl"
      >
        Faça as contas antes de decidir.
      </h1>
      <p class="text-muted-foreground mt-4 text-base lg:text-[17px]">
        Ferramentas simples para as suas decisões de dinheiro, sem cadastro: as contas são feitas no
        seu navegador.
      </p>
    </section>

    <section aria-labelledby="ferramentas" class="flex flex-col gap-3.5">
      <h2
        id="ferramentas"
        class="text-muted-foreground text-[13px] font-semibold tracking-wider uppercase"
      >
        Ferramentas
      </h2>
      <!-- A new tool added to routes.ts gets its card without touching this page. -->
      <ul class="grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-3.5">
        <li v-for="tool in toolRoutes" :key="tool.name" class="grid">
          <ToolCard
            :to="tool.path"
            :title="tool.meta.title"
            :description="tool.meta.description"
            :icon="tool.meta.icon"
          />
        </li>
      </ul>
    </section>
  </div>
</template>
