export type RateUnit = 'yearly' | 'monthly'

export interface LoanInput {
  /** Valor financiado, inteiro em centavos. */
  principalCents: number
  /** Taxa mensal em decimal: 0.01 = 1% a.m. */
  monthlyRate: number
  /** Prazo em meses. */
  months: number
  /** Amortização extra paga todo mês, inteira em centavos. Padrão: 0. */
  extraMonthlyCents?: number
}

/** O que o usuário preenche, antes de validar. `NaN` é um campo vazio ou ilegível. */
export interface SimulationInput {
  principalCents: number
  /** Em decimal, na unidade de `rateUnit`: 0.105 com `yearly` = 10,5% a.a. */
  rate: number
  rateUnit: RateUnit
  months: number
  extraMonthlyCents: number
}

export interface Installment {
  month: number
  /** Juros + amortização, sem o extra. */
  paymentCents: number
  interestCents: number
  amortizationCents: number
  extraCents: number
  /** Saldo devedor depois do pagamento. */
  balanceCents: number
}

export interface Schedule {
  installments: Installment[]
  totalInterestCents: number
  /** Inclui os extras. */
  totalPaidCents: number
  /** Meses efetivos: podem ser menos que o prazo se a dívida acabar antes. */
  months: number
}
