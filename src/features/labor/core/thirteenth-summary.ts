/** O que a página do 13º mostra: os valores e as frases que explicam cada parcela. */
import { compareDates } from '@/shared/core/dates'
import { roundHalfUp } from '@/shared/core/money'
import { closedDayCauses, type DueDate } from './business-days'
import { formatDayMonth, formatWeekdayDate } from './date-labels'
import { thirteenthSalary, type ThirteenthSalary } from './thirteenth'
import type { ThirteenthState } from './validation'

export interface InstallmentText {
  /** Até quando a parcela cai, ou por que não há data. */
  readonly when: string
  readonly note: string | null
}

export interface ThirteenthSummary {
  readonly pay: ThirteenthSalary
  /** Salário mais a média de adicionais, a base do cálculo. */
  readonly monthlyCents: number
  readonly first: InstallmentText
  readonly second: InstallmentText
  /** Ano das tabelas usadas no lugar das de um ano que ainda não tem as suas, ou `null`. */
  readonly fallbackTableYear: number | null
}

/** Por que a data mostrada não é a da lei, ou `null` quando é. */
function movedDate({ legal, date }: DueDate): string | null {
  if (compareDates(legal, date) === 0) return null

  const causes = closedDayCauses(legal).join(' e ')

  return `${formatDayMonth(legal)} cai num ${causes}: mostramos o dia útil anterior.`
}

function firstText({ grossCents, firstInstallment }: ThirteenthSalary): InstallmentText {
  const { amountCents, due } = firstInstallment

  if (!due) return { when: 'já veio com as férias', note: 'Não há mais data a esperar.' }

  if (amountCents === 0) {
    return {
      when: 'sem adiantamento',
      note: 'A 1ª parcela conta os meses até novembro com mais de 15 dias, e não houve nenhum.',
    }
  }

  const rule =
    amountCents === roundHalfUp(grossCents / 2)
      ? 'Metade do 13º, sem INSS e sem IR.'
      : 'Sem INSS e sem IR, contada pelos meses até novembro.'

  return {
    when: `até ${formatWeekdayDate(due.date)}`,
    note: [rule, movedDate(due)].filter(Boolean).join(' '),
  }
}

export function thirteenthSummary(state: ThirteenthState): ThirteenthSummary {
  const pay = thirteenthSalary(state)
  const { due } = pay.secondInstallment

  return {
    pay,
    monthlyCents: state.salaryCents + state.averageExtrasCents,
    first: firstText(pay),
    second: { when: `até ${formatWeekdayDate(due.date)}`, note: movedDate(due) },
    fallbackTableYear: pay.taxTableYear === state.year ? null : pay.taxTableYear,
  }
}
