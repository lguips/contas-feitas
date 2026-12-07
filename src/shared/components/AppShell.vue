<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue'
import { START_LOCATION, useRouter } from 'vue-router'
import AppHeader from '@/shared/components/AppHeader.vue'
import AppSidebar from '@/shared/components/AppSidebar.vue'
import { SidebarProvider } from '@/shared/components/ui/sidebar'
import { Toaster } from '@/shared/components/ui/sonner'
import { REPOSITORY_URL } from '@/shared/links'
import 'vue-sonner/style.css'

const router = useRouter()
const page = useTemplateRef('page')
const content = useTemplateRef('content')

// A screen reader does not announce a client-side navigation: focusing the new title does.
watch(router.currentRoute, async (to, from) => {
  // The first load keeps the browser's focus. A query change is the same page: the
  // simulation writes to the URL while the user types.
  if (from === START_LOCATION || to.path === from.path) return
  await nextTick()
  page.value?.querySelector('h1')?.focus()
})

// Focus by hand: following the #conteudo link would add a hash to the shareable URL.
function skipToContent() {
  content.value?.focus()
}
</script>

<template>
  <!-- Always open: the desktop sidebar has no button to bring it back if it is collapsed. -->
  <SidebarProvider :open="true" style="--sidebar-width: 15rem">
    <a
      href="#conteudo"
      class="bg-primary text-primary-foreground sr-only z-50 rounded-lg font-semibold focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-4 focus:py-3"
      @click.prevent="skipToContent"
    >
      Pular para o conteúdo
    </a>

    <AppSidebar />

    <div ref="page" class="flex min-w-0 flex-1 flex-col">
      <AppHeader />
      <main
        id="conteudo"
        ref="content"
        tabindex="-1"
        class="flex-1 px-4 py-5 outline-none lg:px-10"
      >
        <slot />
      </main>
      <footer class="text-muted-foreground border-t px-4 py-4 text-xs lg:px-10">
        <p>{{ router.currentRoute.value.meta.disclaimer ?? 'Os cálculos são educativos.' }}</p>
        <!-- On desktop this link lives at the bottom of the sidebar. -->
        <a :href="REPOSITORY_URL" class="inline-block py-1 underline lg:hidden">
          Código-fonte no GitHub
        </a>
      </footer>
    </div>

    <!-- Where `useNotify` shows its messages. -->
    <Toaster position="bottom-center" container-aria-label="Avisos" />
  </SidebarProvider>
</template>
