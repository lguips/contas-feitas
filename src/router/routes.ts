import type { RouteRecordRaw } from 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    description?: string
    /** Icon name in lucide-vue-next */
    icon?: string
  }
}

export type ToolRoute = RouteRecordRaw & {
  name: string
  meta: { title: string; description: string; icon: string }
}

// The menu and the Home page are built from this list.
export const toolRoutes: ToolRoute[] = [
  {
    path: '/financiamento',
    name: 'financing',
    component: () => import('@/features/financing/FinancingView.vue'),
    meta: {
      title: 'Financiamento',
      description: 'Compare Price e SAC e veja quanto economizar com amortização extra.',
      icon: 'Calculator',
    },
  },
]
