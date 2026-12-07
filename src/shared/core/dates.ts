/** Dia do calendário, sem hora nem fuso. O mês vai de 1 a 12. */
export interface PlainDate {
  readonly year: number
  readonly month: number
  readonly day: number
}

/** 0 é domingo e 6 é sábado, como no `Date`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

const MS_PER_DAY = 86_400_000

/**
 * Meia-noite em UTC, onde todo dia tem 24 horas: no horário local, o horário de verão faz um dia
 * ter 23 ou 25. Usa `setUTCFullYear` porque o `Date.UTC` lê os anos de 0 a 99 como 1900 e tanto.
 */
function toUtc({ year, month, day }: PlainDate): Date {
  const utc = new Date(0)
  utc.setUTCFullYear(year, month - 1, day)

  return utc
}

function fromUtc(utc: Date): PlainDate {
  return { year: utc.getUTCFullYear(), month: utc.getUTCMonth() + 1, day: utc.getUTCDate() }
}

/** Soma dias corridos; um número negativo volta no calendário. */
export function addDays(date: PlainDate, days: number): PlainDate {
  if (!Number.isInteger(days)) throw new RangeError(`days must be an integer, got ${days}`)

  return fromUtc(new Date(toUtc(date).getTime() + days * MS_PER_DAY))
}

export function dayOfWeek(date: PlainDate): Weekday {
  return toUtc(date).getUTCDay() as Weekday
}

/** Dias de `from` até `to`; negativo quando `to` vem antes. */
export function diffInDays(from: PlainDate, to: PlainDate): number {
  return (toUtc(to).getTime() - toUtc(from).getTime()) / MS_PER_DAY
}

/**
 * Para ordenar: negativo quando `a` vem antes de `b`, zero no mesmo dia. Não cria `Date`, então
 * serve para ordenar listas grandes.
 */
export function compareDates(a: PlainDate, b: PlainDate): number {
  return a.year - b.year || a.month - b.month || a.day - b.day
}

/** Escreve no formato `AAAA-MM-DD`. */
export function formatPlainDate({ year, month, day }: PlainDate): string {
  const pad = (value: number, width: number) => String(value).padStart(width, '0')

  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Lê `AAAA-MM-DD` e devolve `null` se o texto não for um dia que existe. O `Date` não recusa
 * 30 de fevereiro, ele passa para março; por isso a data é escrita de volta e comparada.
 */
export function parsePlainDate(text: string): PlainDate | null {
  const match = ISO_DATE_PATTERN.exec(text)

  if (!match) return null

  const [, year, month, day] = match
  const date = fromUtc(toUtc({ year: Number(year), month: Number(month), day: Number(day) }))

  return formatPlainDate(date) === text ? date : null
}
