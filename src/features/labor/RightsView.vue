<script setup lang="ts">
import BaseAccordion from '@/shared/components/base/BaseAccordion.vue'
import { ArrowRightIcon } from '@/shared/icons'
import { RIGHTS_SECTIONS } from './content/rights'
</script>

<template>
  <div class="flex max-w-[48.75rem] flex-col gap-6">
    <p class="text-muted-foreground">
      Respostas curtas, com a lei de cada uma e o atalho para a calculadora certa.
    </p>

    <section v-for="section in RIGHTS_SECTIONS" :key="section.id" :aria-labelledby="section.id">
      <h2 :id="section.id" class="mb-2.5 text-xl font-bold">{{ section.title }}</h2>
      <BaseAccordion :items="section.rights">
        <template #default="{ item }">
          <p>{{ item.answer }}</p>
          <div class="-mt-1.5 flex flex-wrap items-center gap-x-4 text-[13px]">
            <RouterLink
              v-if="item.tool"
              :to="{ name: item.tool.route }"
              class="inline-flex min-h-8 items-center gap-1 font-semibold text-primary"
            >
              {{ item.tool.label }}
              <ArrowRightIcon class="size-3.5" aria-hidden="true" />
            </RouterLink>
            <a
              v-for="source in item.sources"
              :key="source.label"
              :href="source.href"
              class="inline-flex min-h-8 items-center text-muted-foreground"
            >
              {{ source.label }}
            </a>
          </div>
        </template>
      </BaseAccordion>
    </section>
  </div>
</template>
