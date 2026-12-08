import type { Component } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import {
  BookIcon,
  CalculatorIcon,
  CalendarIcon,
  GiftIcon,
  SunIcon,
  WalletIcon,
} from '@/shared/icons'
import { toolPaths, type ToolPath } from './paths'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    description?: string
    /** Section of the menu and the Home page; without it, the default one */
    group?: string
    /** Footer warning of the page; without it, the general one */
    disclaimer?: string
    /** Component from @/shared/icons */
    icon?: Component
  }
}

export type ToolRoute = RouteRecordRaw & {
  path: ToolPath
  name: string
  meta: {
    title: string
    description: string
    icon: Component
    group?: string
    disclaimer?: string
  }
}

const LABOR_GROUP = 'Férias e 13º'
const EMPLOYMENT_GROUP = 'Emprego'
const LABOR_DISCLAIMER = 'Os cálculos são educativos e não substituem o holerite nem o RH.'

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
      disclaimer: 'Os cálculos são educativos e não substituem a proposta de um banco.',
    },
  },
  {
    path: toolPaths.vacation,
    name: 'vacation',
    component: () => import('@/features/labor/VacationView.vue'),
    meta: {
      title: 'Férias',
      description: 'Escolha a data e veja quanto você recebe, em que dia, e como fica o salário.',
      icon: SunIcon,
      group: LABOR_GROUP,
      disclaimer: LABOR_DISCLAIMER,
    },
  },
  {
    path: toolPaths.thirteenth,
    name: 'thirteenth',
    component: () => import('@/features/labor/ThirteenthView.vue'),
    meta: {
      title: '13º salário',
      description: 'Veja quanto vem em cada parcela, até que dia, e por que a segunda é menor.',
      icon: GiftIcon,
      group: LABOR_GROUP,
      disclaimer: LABOR_DISCLAIMER,
    },
  },
  {
    path: toolPaths.vacationPlanner,
    name: 'vacation-planner',
    component: () => import('@/features/labor/VacationPlannerView.vue'),
    meta: {
      title: 'Melhores datas',
      description: 'Descubra as datas de férias que mais emendam com folgas e feriados.',
      icon: CalendarIcon,
      group: LABOR_GROUP,
      disclaimer: LABOR_DISCLAIMER,
    },
  },
  {
    path: toolPaths.rights,
    name: 'rights',
    component: () => import('@/features/labor/RightsView.vue'),
    meta: {
      title: 'Seus direitos',
      description: 'Perguntas sobre férias, 13º e salário, com a lei de cada resposta.',
      icon: BookIcon,
      group: LABOR_GROUP,
      disclaimer: LABOR_DISCLAIMER,
    },
  },
  {
    path: toolPaths.netSalary,
    name: 'net-salary',
    component: () => import('@/features/labor/NetSalaryView.vue'),
    meta: {
      title: 'Salário líquido',
      description: 'Veja quanto cai na conta, para onde vai o resto e quanto pedir de bruto.',
      icon: WalletIcon,
      group: EMPLOYMENT_GROUP,
      disclaimer: LABOR_DISCLAIMER,
    },
  },
]
