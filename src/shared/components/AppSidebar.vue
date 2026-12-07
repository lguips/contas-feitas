<script setup lang="ts">
import { watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { toolRoutes } from '@/router/routes'
import AppBrand from '@/shared/components/AppBrand.vue'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/shared/components/ui/sidebar'
import { CodeIcon, HouseIcon } from '@/shared/icons'
import { REPOSITORY_URL } from '@/shared/links'

const route = useRoute()
const { setOpenMobile } = useSidebar()

// The phone drawer does not close by itself when the page changes, including by the back button.
watch(
  () => route.path,
  () => setOpenMobile(false),
)

// A new tool added to routes.ts shows up here without touching the layout.
const items = [
  { path: '/', title: 'Início', icon: HouseIcon },
  ...toolRoutes.map(({ path, meta }) => ({ path, title: meta.title, icon: meta.icon })),
]

const itemClass =
  'text-muted-foreground h-12 lg:h-10 gap-2.5 px-2.5 data-active:font-semibold [&_svg]:size-4.5'
</script>

<template>
  <Sidebar>
    <SidebarHeader class="px-6 pt-6 pb-3">
      <AppBrand />
    </SidebarHeader>

    <SidebarContent>
      <nav aria-label="Ferramentas">
        <SidebarGroup class="px-3.5">
          <SidebarGroupLabel class="text-muted-foreground px-2.5 font-semibold uppercase">
            Ferramentas
          </SidebarGroupLabel>
          <SidebarMenu class="gap-1">
            <SidebarMenuItem v-for="item in items" :key="item.path">
              <SidebarMenuButton as-child :is-active="route.path === item.path" :class="itemClass">
                <!-- RouterLink sets aria-current="page" on the active item. -->
                <!-- The click closes the drawer even on the current page, where no route changes. -->
                <RouterLink :to="item.path" @click="setOpenMobile(false)">
                  <component :is="item.icon" aria-hidden="true" />
                  <span>{{ item.title }}</span>
                </RouterLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </nav>
    </SidebarContent>

    <SidebarFooter class="px-3.5 pb-4">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton as-child :class="itemClass">
            <a :href="REPOSITORY_URL">
              <CodeIcon aria-hidden="true" />
              <span>Código-fonte no GitHub</span>
            </a>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  </Sidebar>
</template>
