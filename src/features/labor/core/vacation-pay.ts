/**
 * Quanto as férias pagam e como fica o salário dos meses em que elas caem.
 * CLT, arts. 142, 143 e 145: https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm
 * INSS, Decreto 3.048/1999, art. 214: https://www.planalto.gov.br/ccivil_03/decreto/d3048.htm
 * IR, IN RFB 1.500/2014, art. 29: https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=57670
 * Abono, manual do eSocial, rubricas 1930 e 1940, e SC Cosit 209/2021.
 */
import { roundHalfUp } from '@/shared/core/money'
import { dueDate } from './business-days'
import { addDays, diffInDays, type PlainDate } from '@/shared/core/dates'
import { inssContribution } from './inss'
import { irrfWithholding } from './irrf'
import { taxTablesFor } from './tax-tables'
import { thirteenthSalary } from './thirteenth'
import { sellableDays } from './vacation-rules'

const MAX_DAYS = 30
const MAX_SOLD_DAYS = sellableDays(MAX_DAYS)

// A remuneração das férias conta o mês com 30 dias, qualquer que seja ele.
const VACATION_MONTH_DAYS = 30

export interface VacationPayInput {
  /** Salário mensal. */
  readonly salaryCents: number
  /** Média mensal de horas extras, comissões e outros adicionais. */
  readonly averageExtrasCents: number
  readonly start: PlainDate
  /** Dias corridos de descanso neste período. */
  readonly days: number
  /** Dias vendidos (abono pecuniário), pagos junto com este período. */
  readonly soldDays: number
  readonly dependents: number
  /** Pediu em janeiro a 1ª parcela do 13º junto com as férias. */
  readonly advanceThirteenth: boolean
}

/** O que é pago antes de as férias começarem. */
export interface VacationReceipt {
  readonly vacationCents: number
  readonly vacationThirdCents: number
  /** Abono pecuniário: sem INSS e sem IR. */
  readonly soldDaysCents: number
  /** O 1/3 sobre o abono: sem INSS, mas com IR. */
  readonly soldThirdCents: number
  /** 1ª parcela do 13º, sem desconto; zero quando não vem com estas férias. */
  readonly thirteenthAdvanceCents: number
  readonly grossCents: number
  readonly inssCents: number
  readonly irrfCents: number
  readonly netCents: number
}

/** O holerite de um mês em que há dias de férias. */
export interface VacationMonthPaycheck {
  readonly year: number
  readonly month: number
  readonly vacationDays: number
  readonly workedDays: number
  /** A parte das férias e do 1/3 que pertence a este mês, já paga no recibo. */
  readonly vacationCents: number
  readonly vacationThirdCents: number
  /** Salário só dos dias trabalhados. */
  readonly salaryCents: number
  readonly inssCents: number
  readonly irrfCents: number
  readonly netCents: number
}

export interface VacationPay {
  readonly receipt: VacationReceipt
  /** Um por mês atingido, em ordem. */
  readonly paychecks: readonly VacationMonthPaycheck[]
  /** Ano da tabela de IR usada no recibo. */
  readonly taxTableYear: number
}

interface VacationMonth {
  readonly year: number
  readonly month: number
  vacationDays: number
}

/**
 * A 1ª parcela do 13º é paga de fevereiro a novembro (Lei 4.749/1965, art. 2º), então férias que
 * começam em janeiro ou dezembro não a trazem.
 */
export function canAdvanceThirteenth(start: PlainDate): boolean {
  return start.month >= 2 && start.month <= 11
}

function monthsCovered(start: PlainDate, days: number): VacationMonth[] {
  const months: VacationMonth[] = []

  for (let offset = 0; offset < days; offset++) {
    const { year, month } = addDays(start, offset)
    const current = months[months.length - 1]

    if (current?.month === month) current.vacationDays++
    else months.push({ year, month, vacationDays: 1 })
  }

  return months
}

// Cada parte já vem arredondada; a última é trocada pelo que falta para a soma fechar no total.
function closingAt(totalCents: number, shares: readonly number[]): number[] {
  const others = shares.slice(0, -1)

  return [...others, others.reduce((rest, share) => rest - share, totalCents)]
}

function thirteenthAdvance(input: VacationPayInput): number {
  const { salaryCents, averageExtrasCents, start, dependents, advanceThirteenth } = input

  if (!advanceThirteenth || !canAdvanceThirteenth(start)) return 0

  // Quem tira férias já completou 12 meses de casa, então a parcela é a cheia.
  return thirteenthSalary({
    year: start.year,
    salaryCents,
    averageExtrasCents,
    dependents,
    hiredOn: null,
    monthsLostToAbsences: [],
    firstPaidWithVacation: true,
  }).firstInstallment.amountCents
}

/**
 * Férias: (salário + média de adicionais) ÷ 30 × dias, mais 1/3.
 *
 * O recibo e os holerites se completam. O INSS é do mês a que as férias se referem: o recibo
 * desconta a tabela sobre a parte de cada mês, e o holerite aplica a tabela sobre salário + férias
 * do mês e abate o que o recibo já descontou. O IR é separado: o das férias no recibo, o do salário
 * no holerite.
 *
 * O salário do mês é o salário ÷ dias do mês × dias trabalhados. A média de adicionais não entra
 * nele, porque os adicionais do mês dependem do que for trabalhado.
 */
export function vacationPay(input: VacationPayInput): VacationPay {
  const { salaryCents, averageExtrasCents, start, days, soldDays, dependents } = input

  assertInput(input)

  const monthlyCents = salaryCents + averageExtrasCents
  const forDays = (count: number) => roundHalfUp((monthlyCents * count) / VACATION_MONTH_DAYS)
  const third = (cents: number) => roundHalfUp(cents / 3)

  const vacationCents = forDays(days)
  const vacationThirdCents = third(vacationCents)
  const soldDaysCents = forDays(soldDays)
  const soldThirdCents = third(soldDaysCents)

  const months = monthsCovered(start, days)
  const vacationByMonth = closingAt(
    vacationCents,
    months.map((month) => forDays(month.vacationDays)),
  )
  const thirdByMonth = closingAt(vacationThirdCents, vacationByMonth.map(third))

  const calculated = months.map(({ year, month, vacationDays }, index) => {
    const { tables } = taxTablesFor(year)
    const vacationShare = vacationByMonth[index]!
    const thirdShare = thirdByMonth[index]!
    const shareCents = vacationShare + thirdShare
    const receiptInssCents = inssContribution(shareCents, tables.inss)

    const monthDays = diffInDays({ year, month, day: 1 }, { year, month: month + 1, day: 1 })
    const workedDays = monthDays - vacationDays
    const workedCents = roundHalfUp((salaryCents * workedDays) / monthDays)
    const inssCents = inssContribution(workedCents + shareCents, tables.inss) - receiptInssCents
    const { taxCents: irrfCents } = irrfWithholding(
      { grossCents: workedCents, inssCents, dependents, kind: 'monthly' },
      tables.irrf,
    )

    const paycheck: VacationMonthPaycheck = {
      year,
      month,
      vacationDays,
      workedDays,
      vacationCents: vacationShare,
      vacationThirdCents: thirdShare,
      salaryCents: workedCents,
      inssCents,
      irrfCents,
      netCents: workedCents - inssCents - irrfCents,
    }

    return { paycheck, receiptInssCents }
  })

  // O IR do recibo segue o ano em que o dinheiro é pago, até 2 dias antes do início.
  const { tables } = taxTablesFor(dueDate(addDays(start, -2)).date.year)
  const inssCents = calculated.reduce((sum, month) => sum + month.receiptInssCents, 0)
  const { taxCents: irrfCents } = irrfWithholding(
    {
      grossCents: vacationCents + vacationThirdCents + soldThirdCents,
      inssCents,
      dependents,
      kind: 'monthly',
    },
    tables.irrf,
  )

  const thirteenthAdvanceCents = thirteenthAdvance(input)
  const grossCents =
    vacationCents + vacationThirdCents + soldDaysCents + soldThirdCents + thirteenthAdvanceCents

  return {
    receipt: {
      vacationCents,
      vacationThirdCents,
      soldDaysCents,
      soldThirdCents,
      thirteenthAdvanceCents,
      grossCents,
      inssCents,
      irrfCents,
      netCents: grossCents - inssCents - irrfCents,
    },
    paychecks: calculated.map((month) => month.paycheck),
    taxTableYear: tables.year,
  }
}

// Os dependentes são conferidos pelo cálculo do IR.
function assertInput(input: VacationPayInput): void {
  const { salaryCents, averageExtrasCents, days, soldDays } = input
  const limits = [
    ['salaryCents', salaryCents, 0, Number.MAX_SAFE_INTEGER],
    ['averageExtrasCents', averageExtrasCents, 0, Number.MAX_SAFE_INTEGER],
    ['days', days, 1, MAX_DAYS],
    ['soldDays', soldDays, 0, MAX_SOLD_DAYS],
    ['days plus soldDays', days + soldDays, 1, MAX_DAYS],
  ] as const

  for (const [name, value, min, max] of limits) {
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new RangeError(`${name} must be an integer from ${min} to ${max}, got ${value}`)
    }
  }
}
