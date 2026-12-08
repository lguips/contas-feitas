import { describe, expect, it } from 'vitest'
import { netSalarySummary } from './net-salary-summary'
import type { NetSalaryState } from './validation'

// R$ 6.000,00 sem descontos: o caso L4 da tabela de referência.
const STATE: NetSalaryState = {
  mode: 'fromGross',
  year: 2026,
  salaryCents: 600_000,
  targetNetCents: 400_000,
  averageExtrasCents: 0,
  dependents: 0,
  alimonyCents: 0,
  transitCostCents: 0,
  otherDeductionsCents: 0,
}

// Intl puts a non-breaking space after "R$".
const clean = (value: unknown) => JSON.parse(JSON.stringify(value).replace(/\s/g, ' '))

const summaryOf = (changes: Partial<NetSalaryState> = {}) =>
  clean(netSalarySummary({ ...STATE, ...changes })) as ReturnType<typeof netSalarySummary>

describe('netSalarySummary', () => {
  it('headlines the net salary and the weight of the deductions', () => {
    const summary = summaryOf()

    expect(summary.headline).toEqual({
      label: 'Seu salário líquido',
      amountCents: 497_339,
      aside: 'de R$ 6.000,00 brutos',
    })
    expect(summary.deductionsShare).toBe('17,1%')
    expect(summary.surplusNote).toBeNull()
    expect(summary.transitNote).toBeNull()
    expect(summary.fallbackTableYear).toBeNull()
  })

  it('writes each INSS bracket with the part of the gross inside it', () => {
    const { inssRows, inssCeilingCents } = summaryOf({ salaryCents: 300_000 })

    expect(inssRows.map((row) => [row.range, row.base, row.rate])).toEqual([
      ['Até R$ 1.621,00', 'sobre R$ 1.621,00', '7,5%'],
      ['R$ 1.621,01 a R$ 2.902,84', 'sobre R$ 1.281,84', '9%'],
      ['R$ 2.902,85 a R$ 4.354,27', 'sobre R$ 97,16', '12%'],
      ['R$ 4.354,28 a R$ 8.475,55', 'o bruto não chega aqui', '14%'],
    ])
    expect(inssCeilingCents).toBe(847_555)
  })

  it('explains the tax of a salary with a partial reduction', () => {
    const { irrf } = summaryOf()

    expect(irrf.deduction).toEqual({
      label: 'INSS',
      note: 'Maior que o desconto simplificado de R$ 607,20, então é o que vale',
      cents: 64_151,
    })
    expect(irrf.tableTaxNote).toBe('27,5% da base, menos R$ 908,73')
    expect(irrf.waivedCents).toBe(0)
    expect(irrf.zones.map((zone) => zone.isCurrent)).toEqual([false, true, false])
    expect(irrf.zones[1]!.title).toBe('R$ 5.000,01 a R$ 7.350,00')
    expect(irrf.reductionText).toBe(
      'Para o seu bruto: R$ 978,62 − 0,133145 × R$ 6.000,00 = R$ 179,75 de redução.',
    )
    expect(irrf.effectiveText).toBe('No fim, o IR é 6,42% do bruto, abaixo dos 27,5% da faixa.')
  })

  it('says the reduction covers the whole tax up to its limit', () => {
    const { irrf } = summaryOf({ salaryCents: 500_000 })

    expect(irrf.deduction).toEqual({
      label: 'Desconto simplificado',
      note: 'Maior que o INSS de R$ 501,51, então entra no lugar dele',
      cents: 60_720,
    })
    expect(irrf.zones[0]!.isCurrent).toBe(true)
    expect(irrf.reductionText).toBe(
      'Para o seu bruto, a redução cobre o imposto inteiro: não há IR.',
    )
    expect(irrf.effectiveText).toBe('No fim, o IR é 0,00% do bruto.')
  })

  it('says there is no reduction above its range', () => {
    const { irrf } = summaryOf({ salaryCents: 1_000_000 })

    expect(irrf.zones[2]!.isCurrent).toBe(true)
    expect(irrf.reductionText).toBe(
      'Acima de R$ 7.350,00 não há redução: vale o imposto da tabela.',
    )
    expect(irrf.effectiveRate).toBe('15,70%')
  })

  it('has nothing to reduce when the base is exempt', () => {
    const { irrf } = summaryOf({ salaryCents: 200_000 })

    expect(irrf.tableTaxNote).toBe('A base está na faixa isenta')
    expect(irrf.reductionText).toBe('Sua base está na faixa isenta: não há imposto para reduzir.')
  })

  it('says so when the partial reduction is bigger than the table tax', () => {
    const { irrf, pay } = summaryOf({ alimonyCents: 220_000 })

    expect(pay.irrf.taxCents).toBe(0)
    expect(irrf.reductionText).toContain('= R$ 179,75 de redução. É mais que o imposto')
  })

  it('adds up the legal deductions it used', () => {
    // O caso L6, com 2 dependentes.
    const { irrf } = summaryOf({ dependents: 2 })

    expect(irrf.deduction.label).toBe('Deduções')
    expect(irrf.deduction.cents).toBe(102_069)
    expect(irrf.deduction.note).toMatch(/^INSS R\$ 641,51 \+ dependentes R\$ 379,18\. Maior/)
  })

  it('keeps the small tax that is not withheld apart', () => {
    // O caso L12: sobram R$ 9,99 de imposto (319,17 − 309,18); com 1 centavo a mais, R$ 10,01.
    expect(summaryOf({ salaryCents: 502_793 }).irrf.waivedCents).toBe(999)
    expect(summaryOf({ salaryCents: 502_794 }).irrf.waivedCents).toBe(0)
  })

  it.each([
    { transitCostCents: 40_000, note: '6% do salário; o custo é R$ 400,00' },
    { transitCostCents: 12_000, note: 'o custo inteiro, que não passa de 6% do salário' },
  ])('explains the transit share of a cost of $transitCostCents', ({ transitCostCents, note }) => {
    expect(summaryOf({ transitCostCents }).transitNote).toBe(note)
  })

  it('headlines the salary to ask for in the inverse mode', () => {
    const summary = summaryOf({ mode: 'fromNet', averageExtrasCents: 30_000 })

    expect(summary.salaryCents).toBe(412_036)
    expect(summary.pay.netCents).toBe(400_000)
    expect(summary.headline).toEqual({
      label: 'Para receber R$ 4.000,00, peça um salário de',
      amountCents: 412_036,
      aside: 'R$ 4.420,36 brutos com os adicionais',
    })
    expect(summary.surplusNote).toBeNull()
  })

  it('does not mention extras that were not informed', () => {
    const { headline } = summaryOf({ mode: 'fromNet' })

    expect(headline.amountCents).toBe(442_036)
    expect(headline.aside).toBe('bruto, sem contar adicionais')
  })

  it('warns that the extras alone already pay more than the target', () => {
    const summary = summaryOf({
      mode: 'fromNet',
      targetNetCents: 100_000,
      averageExtrasCents: 300_000,
    })

    expect(summary.salaryCents).toBe(0)
    expect(summary.surplusNote).toContain('você já recebe R$ 2.751,40 líquidos')
  })

  it('names the year of the tables when it is not the year paid', () => {
    expect(summaryOf({ year: 2027 }).fallbackTableYear).toBe(2026)
  })
})
