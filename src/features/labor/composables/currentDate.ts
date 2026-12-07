import type { PlainDate } from '@/shared/core/dates'

/** O dia de hoje no fuso de quem usa. O core não lê o relógio: recebe a data. */
export function currentDate(): PlainDate {
  const now = new Date()

  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() }
}
