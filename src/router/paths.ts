// No imports here: vite.config.ts reads this list to write one HTML file per tool.
export const toolPaths = {
  financing: '/financiamento',
  vacation: '/ferias',
  thirteenth: '/decimo-terceiro',
  vacationPlanner: '/calendario-de-ferias',
  rights: '/seus-direitos',
  netSalary: '/salario-liquido',
} as const

export type ToolPath = (typeof toolPaths)[keyof typeof toolPaths]
