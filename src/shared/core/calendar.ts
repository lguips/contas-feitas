/** O que os calendários mostram: as marcas de cada dia e o texto de quem não vê as cores. */
import { addDays, diffInDays, formatPlainDate, type PlainDate } from './dates'

/** Um dia pode ter várias; quem usa o calendário decide quais. */
export type DayKind =
  /** Sem trabalho toda semana. */
  | 'off'
  /** Descanso emendado com as férias. */
  | 'rest'
  /** Ponto facultativo. */
  | 'optional'
  /** As férias não podem começar nele. */
  | 'blocked'
  | 'holiday'
  /** Data-limite do pagamento. */
  | 'payment'
  /** Volta ao trabalho. */
  | 'return'
  | 'vacation'

export interface DayMark {
  readonly kinds: readonly DayKind[]
  /** Por que o dia está marcado. É obrigatório para a marca não depender só da cor. */
  readonly note: string
  /** Uma palavra bem curta escrita no dia, como "paga". */
  readonly tag?: string
}

export type MarkFor = (date: PlainDate) => DayMark | undefined

export interface LegendItem {
  readonly kind: DayKind
  readonly label: string
}

export const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const

/** Do domingo ao sábado. */
export const WEEKDAY_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const

/** Todos os dias do mês, que vai de 1 a 12. */
export function monthDays(year: number, month: number): PlainDate[] {
  const first = { year, month, day: 1 }
  const nextFirst =
    month === 12 ? { year: year + 1, month: 1, day: 1 } : { year, month: month + 1, day: 1 }

  return Array.from({ length: diffInDays(first, nextFirst) }, (_, index) => addDays(first, index))
}

const longDate = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** O nome do dia por extenso e, se ele tiver marca, o motivo. */
export function dayLabel(date: PlainDate, mark?: DayMark): string {
  const name = longDate.format(new Date(`${formatPlainDate(date)}T00:00:00Z`))

  return mark ? `${name}. ${mark.note}` : name
}

/**
 * O mês em texto: os dias marcados, juntando os seguidos que têm o mesmo motivo. A folga da semana
 * fica de fora, porque se repete o mês inteiro.
 */
export function monthSummary(year: number, month: number, markFor: MarkFor): string {
  const runs: { from: number; to: number; note: string }[] = []

  for (const date of monthDays(year, month)) {
    const mark = markFor(date)

    if (!mark?.kinds.some((kind) => kind !== 'off')) continue

    const note = mark.note.replace(/\.$/, '')
    const last = runs[runs.length - 1]

    if (last && last.note === note && last.to === date.day - 1) last.to = date.day
    else runs.push({ from: date.day, to: date.day, note })
  }

  const title = `${MONTH_NAMES[month - 1]} de ${year}`

  if (runs.length === 0) return `${title}: nenhum dia marcado.`

  const items = runs.map(
    ({ from, to, note }) => `${from === to ? from : `${from} a ${to}`}: ${note}`,
  )

  return `${title}. ${items.join('; ')}.`
}
