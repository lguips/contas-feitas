import type { TaxTables } from './types'

/** Tabelas mensais de 2026, com valores em centavos. */
export const TAX_TABLES_2026: TaxTables = {
  year: 2026,

  // INSS do empregado: Portaria Interministerial MPS/MF nº 13/2026.
  // https://bibliotecadigital.gestao.gov.br/handle/123456789/534241
  // https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal
  inss: [
    { upToCents: 162_100, rate: 0.075 },
    { upToCents: 290_284, rate: 0.09 },
    { upToCents: 435_427, rate: 0.12 },
    { upToCents: 847_555, rate: 0.14 },
  ],

  // IR na fonte: tabelas da Receita Federal e, para a redução, a Lei 15.270/2025.
  // https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026
  // https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm
  irrf: {
    brackets: [
      { upToCents: 242_880, rate: 0, deductionCents: 0 },
      { upToCents: 282_665, rate: 0.075, deductionCents: 18_216 },
      { upToCents: 375_105, rate: 0.15, deductionCents: 39_416 },
      { upToCents: 466_468, rate: 0.225, deductionCents: 67_549 },
      { upToCents: Infinity, rate: 0.275, deductionCents: 90_873 },
    ],
    dependentDeductionCents: 18_959,
    simplifiedDeductionCents: 60_720,
    reduction: {
      fullUpToCents: 500_000,
      maxCents: 31_289,
      partialUpToCents: 735_000,
      partialBaseCents: 97_862,
      partialRate: 0.133145,
    },
  },
}
