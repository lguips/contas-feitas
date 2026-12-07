/** Uma faixa vai do teto da anterior (exclusive) até `upToCents` (inclusive). */
export interface InssBracket {
  readonly upToCents: number
  readonly rate: number
}

export interface IrrfBracket {
  /** `Infinity` na última faixa, que não tem teto. */
  readonly upToCents: number
  readonly rate: number
  /** Parcela a deduzir: subtraída de `base × alíquota`. */
  readonly deductionCents: number
}

/** Redução do imposto da Lei 15.270/2025, calculada sobre o rendimento bruto, não sobre a base. */
export interface IrrfReduction {
  /** Até este rendimento, a redução é de até `maxCents`. */
  readonly fullUpToCents: number
  readonly maxCents: number
  /** Daí até este rendimento, é `partialBaseCents − partialRate × rendimento`; acima, não há. */
  readonly partialUpToCents: number
  readonly partialBaseCents: number
  readonly partialRate: number
}

export interface IrrfTable {
  readonly brackets: readonly IrrfBracket[]
  readonly dependentDeductionCents: number
  /** Desconto simplificado: substitui o INSS e os dependentes quando for maior que os dois. */
  readonly simplifiedDeductionCents: number
  readonly reduction: IrrfReduction
}

export interface TaxTables {
  readonly year: number
  /** Em ordem crescente; o teto da última é o teto de contribuição. */
  readonly inss: readonly InssBracket[]
  readonly irrf: IrrfTable
}
