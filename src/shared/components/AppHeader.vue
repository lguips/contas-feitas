<script setup lang="ts">
import { useRoute } from 'vue-router'
import AppBrand from '@/shared/components/AppBrand.vue'
import BaseButton from '@/shared/components/base/BaseButton.vue'
import ThemeToggle from '@/shared/components/ThemeToggle.vue'
import { useSidebar } from '@/shared/components/ui/sidebar'
import { MenuIcon } from '@/shared/icons'

const route = useRoute()
const { openMobile, setOpenMobile } = useSidebar()

// The drawer gives focus back to whatever had it, and Safari does not focus a button on tap.
function openMenu(event: MouseEvent) {
  ;(event.currentTarget as HTMLElement).focus()
  setOpenMobile(true)
}
</script>

<template>
  <!-- Phone: a bar with the brand, then the title below it. Desktop: title and toggle in a row. -->
  <header class="grid grid-cols-[1fr_auto] items-center lg:px-10 lg:pt-6">
    <div class="bg-sidebar flex h-14 items-center gap-1 border-b pl-2 lg:hidden">
      <BaseButton
        variant="ghost"
        class="w-12 px-0"
        aria-label="Abrir menu"
        aria-haspopup="dialog"
        :aria-expanded="openMobile"
        @click="openMenu"
      >
        <MenuIcon aria-hidden="true" class="size-5" />
      </BaseButton>
      <AppBrand />
    </div>
    <div
      class="bg-sidebar col-start-2 row-start-1 flex h-14 items-center border-b pr-2 lg:h-auto lg:border-0 lg:bg-transparent lg:pr-0"
    >
      <ThemeToggle />
    </div>
    <!-- The Home page has no title in its route: it writes its own heading. -->
    <h1
      v-if="route.meta.title"
      tabindex="-1"
      class="col-span-2 px-4 pt-5 text-[26px] leading-tight font-bold tracking-tight lg:col-span-1 lg:col-start-1 lg:row-start-1 outline-none lg:p-0 lg:text-3xl"
    >
      {{ route.meta.title }}
    </h1>
  </header>
</template>
