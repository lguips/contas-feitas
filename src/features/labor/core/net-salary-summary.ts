/** O que a página do salário líquido mostra: os valores e as frases que explicam cada desconto. */
import { formatBRL } from '@/shared/core/money'
import { grossFromNet } from './gross-from-net'
import type { InssSlice } from './inss'
import { irrfBracketFor, reductionFor, reductionZone, type ReductionZone } from './irrf'
import { netSalary, type NetSalary } from './net-salary'
import { taxTablesFor } from './tax-tables'
import type { IrrfTable } from './tax-tables/types'
import type { NetSalaryMode, NetSalaryState } from './validation'

export interface Headline {
  readonly label: string
  /** O líquido no modo bruto → líquido; o salário a pedir no inverso. */
  readonly amountCents: number
  readonly aside: string
}

export interface InssRow {
  readonly range: string
  /** A parte do bruto que cai na faixa. */
  readonly base: string
  readonly rate: string
  readonly contributionCents: number
}

export interface ReductionZoneText {
  readonly title: string
  readonly text: string
  readonly isCurrent: boolean
}

export interface IrrfExplanation {
  /** O que sai do rendimento antes da tabela: as deduções legais ou o desconto simplificado. */
  readonly deduction: { readonly label: string; readonly note: string; readonly cents: number }
  readonly tableTaxNote: string
  /** Imposto de até R$ 10,00 que a redução não cobriu e não é retido, ou zero. */
  readonly waivedCents: number
  readonly zones: readonly ReductionZoneText[]
  readonly reductionText: string
  readonly effectiveRate: string
  readonly effectiveText: string
}

export interface NetSalarySummary {
  readonly mode: NetSalaryMode
  /** O salário básico: o digitado, ou o encontrado no modo inverso. */
  readonly salaryCents: number
  readonly averageExtrasCents: number
  readonly pay: NetSalary
  readonly headline: Headline
  /** Aviso de que os adicionais sozinhos já passam do líquido pedido, ou `null`. */
  readonly surplusNote: string | null
  /** Todos os descontos sobre o bruto. */
  readonly deductionsShare: string
  /** Como a parte do vale-transporte foi calculada, ou `null` para quem não usa. */
  readonly transitNote: string | null
  readonly inssRows: readonly InssRow[]
  readonly inssCeilingCents: number
  readonly irrf: IrrfExplanation
  /** Ano das tabelas usadas no lugar das de um ano que ainda não tem as suas, ou `null`. */
  readonly fallbackTableYear: number | null
}

function percent(value: number, minDigits: number, maxDigits: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  }).format(value)
}

const bracketRate = (rate: number) => percent(rate, 0, 1)

function headlineOf(state: NetSalaryState, salaryCents: number, pay: NetSalary): Headline {
  const gross = formatBRL(pay.grossCents)

  if (state.mode === 'fromGross') {
    return {
      label: 'Seu salário líquido',
      amountCents: pay.netCents,
      aside: `de ${gross} brutos`,
    }
  }

  return {
    label: `Para receber ${formatBRL(state.targetNetCents)}, peça um salário de`,
    amountCents: salaryCents,
    aside:
      state.averageExtrasCents > 0
        ? `${gross} brutos com os adicionais`
        : 'bruto, sem contar adicionais',
  }
}

function surplusOf(state: NetSalaryState, pay: NetSalary): string | null {
  if (state.mode === 'fromGross' || pay.netCents <= state.targetNetCents) return null

  return `Só com os adicionais você já recebe ${formatBRL(pay.netCents)} líquidos, mais que os ${formatBRL(state.targetNetCents)} pedidos: nem precisaria de salário.`
}

function transitNoteOf(costCents: number, transitCents: number): string | null {
  if (costCents === 0) return null

  return transitCents < costCents
    ? `6% do salário; o custo é ${formatBRL(costCents)}`
    : 'o custo inteiro, que não passa de 6% do salário'
}

function inssRowsOf(slices: readonly InssSlice[]): InssRow[] {
  return slices.map(({ upToCents, rate, sliceCents, contributionCents }, index) => {
    const previous = slices[index - 1]

    return {
      range: previous
        ? `${formatBRL(previous.upToCents + 1)} a ${formatBRL(upToCents)}`
        : `Até ${formatBRL(upToCents)}`,
      base: sliceCents > 0 ? `sobre ${formatBRL(sliceCents)}` : 'o bruto não chega aqui',
      rate: bracketRate(rate),
      contributionCents,
    }
  })
}

function deductionOf(
  state: NetSalaryState,
  pay: NetSalary,
  table: IrrfTable,
): IrrfExplanation['deduction'] {
  const dependentsCents = state.dependents * table.dependentDeductionCents
  const parts = [
    { name: 'INSS', cents: pay.inssCents },
    { name: 'dependentes', cents: dependentsCents },
    { name: 'pensão', cents: state.alimonyCents },
  ].filter(({ name, cents }) => name === 'INSS' || cents > 0)
  const legalCents = pay.inssCents + dependentsCents + state.alimonyCents
  const onlyInss = parts.length === 1
  const simplified = formatBRL(table.simplifiedDeductionCents)

  if (pay.irrf.usedSimplifiedDeduction) {
    return {
      label: 'Desconto simplificado',
      note: onlyInss
        ? `Maior que o INSS de ${formatBRL(legalCents)}, então entra no lugar dele`
        : `Maior que as deduções de ${formatBRL(legalCents)}, então entra no lugar delas`,
      cents: table.simplifiedDeductionCents,
    }
  }

  const comparison = legalCents > table.simplifiedDeductionCents ? 'Maior que o' : 'Igual ao'
  const sum = parts.map(({ name, cents }) => `${name} ${formatBRL(cents)}`).join(' + ')

  const reason = `${comparison} desconto simplificado de ${simplified}, então é o que vale`

  return {
    label: onlyInss ? 'INSS' : 'Deduções',
    note: onlyInss ? reason : `${sum}. ${reason}`,
    cents: legalCents,
  }
}

function zonesOf(current: ReductionZone, { reduction }: IrrfTable): ReductionZoneText[] {
  const zones: readonly { zone: ReductionZone; title: string; text: string }[] = [
    {
      zone: 'full',
      title: `Até ${formatBRL(reduction.fullUpToCents)}`,
      text: 'a redução zera o imposto',
    },
    {
      zone: 'partial',
      title: `${formatBRL(reduction.fullUpToCents + 1)} a ${formatBRL(reduction.partialUpToCents)}`,
      text: 'ela diminui conforme o salário sobe',
    },
    { zone: 'none', title: 'Acima disso', text: 'não há redução' },
  ]

  return zones.map(({ zone, title, text }) => ({ title, text, isCurrent: zone === current }))
}

function reductionTextOf(pay: NetSalary, zone: ReductionZone, { reduction }: IrrfTable): string {
  const { tableTaxCents } = pay.irrf

  if (tableTaxCents === 0) return 'Sua base está na faixa isenta: não há imposto para reduzir.'

  if (zone === 'full') return 'Para o seu bruto, a redução cobre o imposto inteiro: não há IR.'

  if (zone === 'none') {
    return `Acima de ${formatBRL(reduction.partialUpToCents)} não há redução: vale o imposto da tabela.`
  }

  const cents = reductionFor(pay.grossCents, reduction)
  const rate = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 6 }).format(
    reduction.partialRate,
  )
  const formula = `Para o seu bruto: ${formatBRL(reduction.partialBaseCents)} − ${rate} × ${formatBRL(pay.grossCents)} = ${formatBRL(cents)} de redução.`

  return cents > tableTaxCents
    ? `${formula} É mais que o imposto da tabela, então não há IR.`
    : formula
}

function irrfOf(state: NetSalaryState, pay: NetSalary, table: IrrfTable): IrrfExplanation {
  const { baseCents, tableTaxCents, reductionCents, taxCents } = pay.irrf
  const bracket = irrfBracketFor(baseCents, table)
  const zone = reductionZone(pay.grossCents, table.reduction)
  const effectiveRate = percent(pay.effectiveIrrfRate, 2, 2)
  const comparison = taxCents > 0 ? `, abaixo dos ${bracketRate(bracket.rate)} da faixa` : ''

  return {
    deduction: deductionOf(state, pay, table),
    tableTaxNote:
      bracket.rate === 0
        ? 'A base está na faixa isenta'
        : `${bracketRate(bracket.rate)} da base, menos ${formatBRL(bracket.deductionCents)}`,
    waivedCents: tableTaxCents - reductionCents - taxCents,
    zones: zonesOf(zone, table),
    reductionText: reductionTextOf(pay, zone, table),
    effectiveRate,
    effectiveText: `No fim, o IR é ${effectiveRate} do bruto${comparison}.`,
  }
}

export function netSalarySummary(state: NetSalaryState): NetSalarySummary {
  const { salaryCents, salary: pay } =
    state.mode === 'fromGross'
      ? { salaryCents: state.salaryCents, salary: netSalary(state) }
      : grossFromNet(state.targetNetCents, state)
  const { tables } = taxTablesFor(state.year)
  const share = pay.grossCents === 0 ? 0 : pay.totalDeductionsCents / pay.grossCents

  return {
    mode: state.mode,
    salaryCents,
    averageExtrasCents: state.averageExtrasCents,
    pay,
    headline: headlineOf(state, salaryCents, pay),
    surplusNote: surplusOf(state, pay),
    deductionsShare: percent(share, 1, 1),
    transitNote: transitNoteOf(state.transitCostCents, pay.transitCents),
    inssRows: inssRowsOf(pay.inssSlices),
    inssCeilingCents: tables.inss[tables.inss.length - 1]!.upToCents,
    irrf: irrfOf(state, pay, tables.irrf),
    fallbackTableYear: tables.year === state.year ? null : tables.year,
  }
}
