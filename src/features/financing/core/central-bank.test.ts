import { describe, expect, it } from 'vitest'
import { buildPriceSchedule } from './price'

const firstPaymentCents = (principalCents: number, percent: number, months: number) =>
  buildPriceSchedule({ principalCents, monthlyRate: percent / 100, months }).installments[0]
    ?.paymentCents

// Parcelas devolvidas pela Calculadora do Cidadão (Banco Central), "Financiamento com prestações
// fixas", em 07/12/2026. Colunas: valor em centavos, taxa em % ao mês, meses e parcela em centavos.
describe('price payment against the central bank calculator', () => {
  it.each([
    [100_000, 1, 1, 101_000],
    [100_000, 1, 3, 34_002],
    [99_999, 3.333333, 7, 16_253],
    [100_000, 1, 12, 8_885],
    [500_000, 0.5, 12, 43_033],
    [123_456, 10, 12, 18_119],
    [2_500_000, 1.99, 24, 132_028],
    [1_500_000, 2.5, 36, 63_677],
    [8_000_000, 1.49, 48, 234_499],
    [5_000_000, 1.8, 48, 156_447],
    [5_000_000, 0.99, 60, 110_919],
    [7_345_678, 1.234567, 96, 131_035],
    [20_000_000, 0.8, 120, 259_892],
    [25_000_000, 0.75, 180, 253_566],
    [18_765_432, 0.643403, 200, 167_062],
    [50_000_000, 0.9, 240, 509_306],
    [30_000_000, 0.1, 360, 99_273],
    [10_000_000, 1, 360, 102_861],
    [30_000_000, 0.835516, 360, 263_852],
    [32_000_000, 0.797414, 360, 270_685],
    [10_000_000_000, 0.835516, 360, 87_950_819],
    [15_000_000, 0.5, 420, 85_529],
    [100_000_000, 0.948879, 420, 967_197],
    [10_000_000_000, 0.1, 420, 29_170_252],
    [10_000_000_000, 0.5, 420, 57_019_053],
    [10_000_000_000, 5, 420, 500_000_001],
  ])('%i cents at %f%% a month over %i months', (principalCents, percent, months, expected) => {
    expect(firstPaymentCents(principalCents, percent, months)).toBe(expected)
  })

  it('reads the rate with six decimal places, as the calculator does', () => {
    // 10,5% a.a. vira 0,8355155...% a.m.; na calculadora se digita 0,835516.
    expect(firstPaymentCents(10_000_000_000, 0.8355155, 360)).toBe(87_950_819)
  })

  // Aqui a calculadora devolve R$ 500,01 e uma dívida quase toda na última parcela.
  it('keeps the plain formula for rates too small for that rounding', () => {
    expect(firstPaymentCents(30_000_000, 0.000006, 360)).toBe(83_334)
  })
})
