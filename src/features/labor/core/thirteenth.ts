/**
 * 13º salário (gratificação de Natal).
 * Lei 4.090/1962: https://www.planalto.gov.br/ccivil_03/leis/l4090.htm
 * Lei 4.749/1965: https://www.planalto.gov.br/ccivil_03/leis/l4749.htm
 * Decreto 10.854/2021, arts. 76 a 82:
 * https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/decreto/d10854.htm
 */
import { roundHalfUp } from '@/shared/core/money'
import { dueDate, type DueDate } from './business-days'
import { diffInDays, type PlainDate } from '@/shared/core/dates'
import { inssContribution } from './inss'
import { irrfWithholding } from './irrf'
import { taxTablesFor } from './tax-tables'

// "Fração igual ou superior a quinze dias" vale um mês no 13º (Decreto 10.854, art. 76, § 2º), mas
// na 1ª parcela o texto pede fração "superior a quinze dias" (art. 78, § 4º).
const MIN_DAYS_FOR_MONTH = 15
const MIN_DAYS_FOR_ADVANCE_MONTH = 16

// A 1ª parcela é paga até novembro e só conta os meses até ali.
const LAST_ADVANCE_MONTH = 11

export interface ThirteenthInput {
  /** Ano do 13º, que é também o do pagamento. */
  readonly year: number
  /** Salário mensal. */
  readonly salaryCents: number
  /** Média mensal de horas extras, comissões e outros adicionais. */
  readonly averageExtrasCents: number
  /** Data de admissão; `null` para quem já estava na empresa antes do ano. */
  readonly hiredOn: PlainDate | null
  /**
   * Meses (1 a 12) em que as faltas sem justificativa deixaram menos de 15 dias trabalhados. Faltas
   * justificadas não entram (art. 81).
   */
  readonly monthsLostToAbsences: readonly number[]
  readonly dependents: number
  /** A 1ª parcela veio junto com as férias, a pedido feito em janeiro (art. 79). */
  readonly firstPaidWithVacation: boolean
}

export interface ThirteenthSalary {
  /** Doze avos a que a pessoa tem direito. */
  readonly months: number
  /** O 13º inteiro, antes dos descontos. */
  readonly grossCents: number
  /** Adiantamento, sem desconto nenhum. */
  readonly firstInstallment: {
    readonly amountCents: number
    /** `null` quando já veio com as férias: não há mais data a esperar. */
    readonly due: DueDate | null
  }
  /** O resto, com o INSS e o IR do 13º inteiro. */
  readonly secondInstallment: {
    readonly inssCents: number
    readonly irrfCents: number
    readonly netCents: number
    readonly due: DueDate
  }
  /** As duas parcelas somadas. */
  readonly netCents: number
  /** Ano das tabelas de INSS e IR usadas. */
  readonly taxTableYear: number
}

// Dias do mês já com contrato: zero antes da admissão, o mês inteiro depois dela.
function daysEmployed(hiredOn: PlainDate | null, year: number, month: number): number {
  const start = { year, month, day: 1 }
  // O mês 13 vira janeiro do ano seguinte.
  const end = { year, month: month + 1, day: 1 }
  const from = hiredOn && diffInDays(start, hiredOn) > 0 ? hiredOn : start

  return Math.max(0, diffInDays(from, end))
}

function countMonths(input: ThirteenthInput, lastMonth: number, minDays: number): number {
  const { year, hiredOn, monthsLostToAbsences } = input
  const months = Array.from({ length: lastMonth }, (_, index) => index + 1)

  return months.filter(
    (month) =>
      !monthsLostToAbsences.includes(month) && daysEmployed(hiredOn, year, month) >= minDays,
  ).length
}

/**
 * 1ª parcela: metade do salário (art. 78). Para quem entrou no ano ou perdeu algum mês, metade de
 * 1/12 por mês de serviço até novembro (art. 78, § 4º).
 */
function firstInstallmentCents(input: ThirteenthInput, monthlyCents: number): number {
  const months = countMonths(input, LAST_ADVANCE_MONTH, MIN_DAYS_FOR_ADVANCE_MONTH)
  const wasHiredBefore = input.hiredOn === null || input.hiredOn.year < input.year

  if (wasHiredBefore && months === LAST_ADVANCE_MONTH) return roundHalfUp(monthlyCents / 2)

  return roundHalfUp((monthlyCents * months) / 24)
}

/**
 * Calcula o 13º do ano: (salário + média de adicionais) × meses ÷ 12, pago em duas parcelas. O INSS
 * e o IR incidem só na 2ª, sobre o valor inteiro e em separado do salário de dezembro.
 */
export function thirteenthSalary(input: ThirteenthInput): ThirteenthSalary {
  const { year, salaryCents, averageExtrasCents, dependents, firstPaidWithVacation } = input

  assertInput(input)

  const { tables } = taxTablesFor(year)
  const monthlyCents = salaryCents + averageExtrasCents
  const months = countMonths(input, 12, MIN_DAYS_FOR_MONTH)
  const grossCents = roundHalfUp((monthlyCents * months) / 12)
  const advanceCents = firstInstallmentCents(input, monthlyCents)

  const inssCents = inssContribution(grossCents, tables.inss)
  const { taxCents: irrfCents } = irrfWithholding(
    { grossCents, inssCents, dependents, kind: 'thirteenth' },
    tables.irrf,
  )
  const netCents = grossCents - inssCents - irrfCents

  return {
    months,
    grossCents,
    firstInstallment: {
      amountCents: advanceCents,
      due: firstPaidWithVacation ? null : dueDate({ year, month: 11, day: 30 }),
    },
    secondInstallment: {
      inssCents,
      irrfCents,
      netCents: netCents - advanceCents,
      due: dueDate({ year, month: 12, day: 20 }),
    },
    netCents,
    taxTableYear: tables.year,
  }
}

// Os dependentes são conferidos pelo cálculo do IR, e o ano, pela escolha da tabela.
function assertInput({
  salaryCents,
  averageExtrasCents,
  monthsLostToAbsences,
}: ThirteenthInput): void {
  for (const [name, value] of Object.entries({ salaryCents, averageExtrasCents })) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`${name} must be a non-negative integer, got ${value}`)
    }
  }

  const invalid = monthsLostToAbsences.find(
    (month) => !Number.isInteger(month) || month < 1 || month > 12,
  )

  if (invalid !== undefined) {
    throw new RangeError(`monthsLostToAbsences must hold months from 1 to 12, got ${invalid}`)
  }
}
