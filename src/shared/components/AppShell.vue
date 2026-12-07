<script setup lang="ts">
import { useTemplateRef } from 'vue'
import AppHeader from '@/shared/components/AppHeader.vue'
import AppSidebar from '@/shared/components/AppSidebar.vue'
import { SidebarProvider } from '@/shared/components/ui/sidebar'
import { REPOSITORY_URL } from '@/shared/links'

const content = useTemplateRef('content')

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

    <div class="flex min-w-0 flex-1 flex-col">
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
        <p>Os cálculos são educativos e não substituem a proposta de um banco.</p>
        <!-- On desktop this link lives at the bottom of the sidebar. -->
        <a :href="REPOSITORY_URL" class="mt-1 inline-block underline lg:hidden">
          Código-fonte no GitHub
        </a>
      </footer>
    </div>
  </SidebarProvider>
</template>
