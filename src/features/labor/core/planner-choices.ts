/** As opções que a página de melhores datas oferece e o que ela diz sobre o resultado. */
import type { PlainDate } from '@/shared/core/dates'
import { formatDayMonth } from './date-labels'
import { MAX_YEAR } from './validation'

// As divisões mais usadas de cada total (CLT, art. 134, § 1º). Abaixo de 19 dias não há como dividir.
const SPLITS: Readonly<Record<number, readonly (readonly number[])[]>> = {
  30: [[30], [20, 10], [15, 15], [14, 8, 8]],
  24: [[24], [14, 10], [14, 5, 5]],
  20: [[20], [14, 6], [15, 5]],
}

/** A divisão `current`, vinda de um link, entra na lista quando não é uma das oferecidas. */
export function splitChoices(
  daysToTake: number,
  current: readonly number[],
): readonly (readonly number[])[] {
  const choices = SPLITS[daysToTake] ?? [[daysToTake]]
  const isCurrent = (split: readonly number[]) => split.join() === current.join()

  return choices.some(isCurrent) ? choices : [...choices, current]
}

/** O primeiro ano com datas, o seguinte e o que estiver escolhido. */
export function yearChoices(firstYear: number, selected: number): number[] {
  return [...new Set([firstYear, Math.min(firstYear + 1, MAX_YEAR), selected])].sort()
}

/** Avisa que parte do ano ficou de fora, quando é o caso. */
export function noticeNote(year: number, earliestStart: PlainDate): string | undefined {
  const isCut = year === earliestStart.year && (earliestStart.month > 1 || earliestStart.day > 1)

  if (isCut) {
    return `Só entram inícios a partir de ${formatDayMonth(earliestStart)}: as férias são avisadas com 30 dias de antecedência (CLT, art. 135).`
  }
}

/** Por que não há sugestão nenhuma. */
export function emptyMessage(year: number, earliestStart: PlainDate): string {
  return year < earliestStart.year
    ? `Não dá mais para marcar férias em ${year}: elas são avisadas com 30 dias de antecedência. Escolha outro ano.`
    : `Nenhuma data de ${year} comporta essa divisão. Tente outra divisão ou outro ano.`
}
