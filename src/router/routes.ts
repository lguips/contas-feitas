import type { Component } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import { CalculatorIcon } from '@/shared/icons'
import { toolPaths, type ToolPath } from './paths'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    description?: string
    /** Section of the menu and the Home page; without it, the default one */
    group?: string
    /** Component from @/shared/icons */
    icon?: Component
  }
}

export type ToolRoute = RouteRecordRaw & {
  path: ToolPath
  name: string
  meta: { title: string; description: string; icon: Component; group?: string }
}

// The menu and the Home page are built from this list.
export const toolRoutes: ToolRoute[] = [
  {
    path: toolPaths.financing,
    name: 'financing',
    component: () => import('@/features/financing/FinancingView.vue'),
    meta: {
      title: 'Financiamento',
      description: 'Compare Price e SAC e veja quanto economizar com amortização extra.',
      icon: CalculatorIcon,
    },
  },
]
