import { formatBRL } from '@/shared/core/money'
import { compareDates, type PlainDate, type Weekday } from '@/shared/core/dates'
import { netSalary, type NetSalaryInput } from './net-salary'
import type { ThirteenthInput } from './thirteenth'
import type { VacationPayInput } from './vacation-pay'
import type { PlannerOptions } from './vacation-planner'
import type { WorkerProfile } from './worker-profile'
import { sellableDays, splitProblem, startRestriction, type WorkWeek } from './vacation-rules'

export type VacationState = VacationPayInput & { readonly workWeek: WorkWeek }

export type ThirteenthState = ThirteenthInput

export type PlannerState = PlannerOptions & {
  /** O direito menos os dias vendidos. */
  readonly daysToTake: number
  readonly periodDays: readonly number[]
}

/** O que a pessoa digita: o salário, ou o líquido que quer receber. */
export type NetSalaryMode = 'fromGross' | 'fromNet'

/**
 * Cada modo usa um dos dois valores: `salaryCents` no `fromGross` e `targetNetCents` no `fromNet`.
 * O outro fica guardado para a volta.
 */
export type NetSalaryState = NetSalaryInput & {
  readonly mode: NetSalaryMode
  readonly targetNetCents: number
}

export type ValidationResult<F extends string> =
  { ok: true } | { ok: false; errors: Partial<Record<F, string>> }

export type VacationField =
  'salaryCents' | 'averageExtrasCents' | 'dependents' | 'workWeek' | 'start' | 'days' | 'soldDays'

export type ProfileField = keyof WorkerProfile

export type ThirteenthField =
  'year' | 'salaryCents' | 'averageExtrasCents' | 'dependents' | 'hiredOn' | 'monthsLostToAbsences'

export type PlannerField = 'year' | 'workWeek' | 'daysToTake' | 'periodDays' | 'localHolidays'

export type NetSalaryField =
  | 'salaryCents'
  | 'targetNetCents'
  | 'averageExtrasCents'
  | 'dependents'
  | 'alimonyCents'
  | 'transitCostCents'
  | 'otherDeductionsCents'

const MIN_SALARY_CENTS = 10_000
const MAX_SALARY_CENTS = 100_000_000
const MAX_DEPENDENTS = 20

// A primeira tabela de INSS e IR é a de 2026; a Páscoa está conferida nos testes até 2035.
export const MIN_YEAR = 2026
export const MAX_YEAR = 2035

// Antes disso o recibo das férias seria pago em 2025, que não tem tabela.
export const MIN_VACATION_START: PlainDate = { year: MIN_YEAR, month: 1, day: 5 }
export const MAX_VACATION_START: PlainDate = { year: MAX_YEAR, month: 12, day: 31 }

export const FULL_VACATION_DAYS = 30
export const SOLD_DAYS = sellableDays(FULL_VACATION_DAYS)

/** O direito pelas faltas (CLT, art. 130), inteiro ou sem o terço vendido (art. 143). */
export const DAYS_TO_TAKE_OPTIONS: readonly number[] = [30, 24, 20, 18, 16, 12, 8]

export const MAX_LOCAL_HOLIDAYS = 20

function isIntegerBetween(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max
}

function result<F extends string>(
  messages: Record<F, string | undefined | null>,
): ValidationResult<F> {
  const errors = Object.fromEntries(
    Object.entries(messages).filter(([, message]) => message),
  ) as Partial<Record<F, string>>

  return Object.keys(errors).length === 0 ? { ok: true } : { ok: false, errors }
}

function salaryError(salaryCents: number): string | undefined {
  if (Number.isNaN(salaryCents)) return 'Informe o salário.'

  if (!isIntegerBetween(salaryCents, MIN_SALARY_CENTS, MAX_SALARY_CENTS)) {
    return `O salário precisa ficar entre ${formatBRL(MIN_SALARY_CENTS)} e ${formatBRL(MAX_SALARY_CENTS)}.`
  }
}

function extrasError(averageExtrasCents: number): string | undefined {
  if (Number.isNaN(averageExtrasCents)) return 'Informe a média de adicionais, ou zero.'

  if (!isIntegerBetween(averageExtrasCents, 0, MAX_SALARY_CENTS)) {
    return `A média de adicionais precisa ficar entre ${formatBRL(0)} e ${formatBRL(MAX_SALARY_CENTS)}.`
  }
}

function dependentsError(dependents: number): string | undefined {
  if (Number.isNaN(dependents)) return 'Informe o número de dependentes, ou zero.'

  if (!isIntegerBetween(dependents, 0, MAX_DEPENDENTS)) {
    return `Os dependentes precisam ser um número inteiro de 0 a ${MAX_DEPENDENTS}.`
  }
}

function yearError(year: number): string | undefined {
  if (!isIntegerBetween(year, MIN_YEAR, MAX_YEAR)) {
    return `Escolha um ano de ${MIN_YEAR} a ${MAX_YEAR}.`
  }
}

// Precisa sobrar um dia da semana de trabalho sem repouso nos 2 dias seguintes (CLT, art. 134, § 3º).
export function workWeekError({ paidRestDays, otherDaysOff }: WorkWeek): string | undefined {
  if (paidRestDays.length === 0) return 'Escolha pelo menos um dia de repouso semanal.'

  const weekdays: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6]
  const isRest = (day: number) => paidRestDays.includes((day % 7) as Weekday)
  const hasStart = weekdays.some(
    (day) => !isRest(day) && !otherDaysOff.includes(day) && !isRest(day + 1) && !isRest(day + 2),
  )

  if (!hasStart) return 'Com essas folgas, não sobra um dia em que as férias possam começar.'
}

function startError(start: PlainDate, workWeek: WorkWeek): string | null {
  if (compareDates(start, MIN_VACATION_START) < 0 || compareDates(start, MAX_VACATION_START) > 0) {
    return `Escolha um início entre 05/01/${MIN_YEAR} e 31/12/${MAX_YEAR}.`
  }

  return startRestriction(start, workWeek)
}

// O período vale se for o descanso inteiro ou se o que sobra formar outro período aceito.
function periodError(days: number, daysToTake: number): string | undefined {
  if (Number.isNaN(days)) return 'Informe os dias de férias.'

  if (!isIntegerBetween(days, 1, daysToTake)) {
    return `Os dias de férias precisam ser um número inteiro de 1 a ${daysToTake}.`
  }

  const rest = daysToTake - days

  if (rest > 0 && splitProblem([days, rest], daysToTake)) {
    return `Não dá para tirar ${days} dias de ${daysToTake}: cada período precisa de 5 dias ou mais, e um deles, de 14 ou mais.`
  }
}

/** Confere o que as páginas dividem. */
export function validateProfile(profile: WorkerProfile): ValidationResult<ProfileField> {
  return result<ProfileField>({
    salaryCents: salaryError(profile.salaryCents),
    averageExtrasCents: extrasError(profile.averageExtrasCents),
    dependents: dependentsError(profile.dependents),
    workWeek: workWeekError(profile.workWeek),
  })
}

/** Confere o formulário de férias e devolve todas as mensagens de uma vez. */
export function validateVacation(state: VacationState): ValidationResult<VacationField> {
  const { workWeek, soldDays } = state
  const workWeekMessage = workWeekError(workWeek)
  const soldMessage =
    soldDays === 0 || soldDays === SOLD_DAYS
      ? undefined
      : `O abono é de ${SOLD_DAYS} dias, ou nenhum.`

  return result<VacationField>({
    salaryCents: salaryError(state.salaryCents),
    averageExtrasCents: extrasError(state.averageExtrasCents),
    dependents: dependentsError(state.dependents),
    workWeek: workWeekMessage,
    // Com a semana errada, o motivo da recusa do dia não faria sentido.
    start: workWeekMessage ? undefined : startError(state.start, workWeek),
    days: periodError(state.days, FULL_VACATION_DAYS - (soldMessage ? 0 : soldDays)),
    soldDays: soldMessage,
  })
}

function hiredOnError(hiredOn: PlainDate | null, year: number): string | undefined {
  if (hiredOn && hiredOn.year !== year) {
    return `Informe uma admissão em ${year}. Quem entrou antes deixa o campo vazio.`
  }
}

function absencesError(months: readonly number[]): string | undefined {
  const isValid =
    months.every((month) => isIntegerBetween(month, 1, 12)) &&
    new Set(months).size === months.length

  if (!isValid) return 'Marque cada mês uma vez só.'
}

/** Confere o formulário do 13º. */
export function validateThirteenth(state: ThirteenthState): ValidationResult<ThirteenthField> {
  return result<ThirteenthField>({
    year: yearError(state.year),
    salaryCents: salaryError(state.salaryCents),
    averageExtrasCents: extrasError(state.averageExtrasCents),
    dependents: dependentsError(state.dependents),
    hiredOn: hiredOnError(state.hiredOn, state.year),
    monthsLostToAbsences: absencesError(state.monthsLostToAbsences),
  })
}

// Um período que começa no fim do ano termina no seguinte, e o feriado de lá também conta.
export function holidaysOfPlan(holidays: readonly PlainDate[], year: number): PlainDate[] {
  return holidays.filter((date) => date.year === year || date.year === year + 1)
}

function localHolidaysError(holidays: readonly PlainDate[], year: number): string | undefined {
  if (holidays.length > MAX_LOCAL_HOLIDAYS) {
    return `Informe até ${MAX_LOCAL_HOLIDAYS} feriados locais.`
  }

  if (holidaysOfPlan(holidays, year).length < holidays.length) {
    return `Os feriados locais precisam ser de ${year} ou ${year + 1}.`
  }
}

/** Por que essa data não entra na lista de feriados locais, ou `undefined` se entra. */
export function newHolidayError(
  date: PlainDate | null,
  holidays: readonly PlainDate[],
  year: number,
): string | undefined {
  if (!date) return 'Informe a data do feriado.'

  if (holidays.some((other) => compareDates(other, date) === 0)) {
    return 'Essa data já está na lista.'
  }

  return localHolidaysError([...holidays, date], year)
}

/** Confere o formulário de melhores datas. */
export function validatePlanner(state: PlannerState): ValidationResult<PlannerField> {
  const { daysToTake, periodDays } = state
  const isKnownTotal = DAYS_TO_TAKE_OPTIONS.includes(daysToTake)
  const hasDays = periodDays.length > 0 && periodDays.every((days) => isIntegerBetween(days, 1, 30))

  return result<PlannerField>({
    year: yearError(state.year),
    workWeek: workWeekError(state.workWeek),
    daysToTake: isKnownTotal
      ? undefined
      : `Os dias de férias podem ser ${DAYS_TO_TAKE_OPTIONS.join(', ')}.`,
    periodDays: !hasDays
      ? 'Informe os dias de cada período.'
      : isKnownTotal
        ? splitProblem(periodDays, daysToTake)
        : undefined,
    localHolidays: localHolidaysError(state.localHolidays, state.year),
  })
}

function targetNetError(targetNetCents: number): string | undefined {
  if (Number.isNaN(targetNetCents)) return 'Informe quanto você quer receber.'

  if (!isIntegerBetween(targetNetCents, MIN_SALARY_CENTS, MAX_SALARY_CENTS)) {
    return `O líquido precisa ficar entre ${formatBRL(MIN_SALARY_CENTS)} e ${formatBRL(MAX_SALARY_CENTS)}.`
  }
}

// `subject` abre a frase da faixa aceita, já com o verbo no número certo.
function deductionError(cents: number, empty: string, subject: string): string | undefined {
  if (Number.isNaN(cents)) return empty

  if (!isIntegerBetween(cents, 0, MAX_SALARY_CENTS)) {
    return `${subject} entre ${formatBRL(0)} e ${formatBRL(MAX_SALARY_CENTS)}.`
  }
}

/**
 * Confere o formulário do salário líquido. No modo bruto → líquido, também recusa descontos que
 * deixariam o líquido negativo; no inverso isso não acontece, porque a conta sobe o salário até
 * pagar todos eles.
 */
export function validateNetSalary(state: NetSalaryState): ValidationResult<NetSalaryField> {
  const fromGross = state.mode === 'fromGross'
  const checked = result<NetSalaryField>({
    salaryCents: fromGross ? salaryError(state.salaryCents) : undefined,
    targetNetCents: fromGross ? undefined : targetNetError(state.targetNetCents),
    averageExtrasCents: extrasError(state.averageExtrasCents),
    dependents: dependentsError(state.dependents),
    alimonyCents: deductionError(
      state.alimonyCents,
      'Informe a pensão, ou zero.',
      'A pensão precisa ficar',
    ),
    transitCostCents: deductionError(
      state.transitCostCents,
      'Informe o custo do vale-transporte, ou zero.',
      'O custo do vale-transporte precisa ficar',
    ),
    otherDeductionsCents: deductionError(
      state.otherDeductionsCents,
      'Informe os outros descontos, ou zero.',
      'Os outros descontos precisam ficar',
    ),
  })

  // A conta só roda com todos os campos válidos.
  if (!checked.ok || !fromGross) return checked

  const { netCents } = netSalary(state)
  if (netCents >= 0) return checked

  // A mensagem fica no último desconto preenchido; o vale-transporte, de até 6%, não causa isso.
  const field = state.otherDeductionsCents > 0 ? 'otherDeductionsCents' : 'alimonyCents'

  return {
    ok: false,
    errors: {
      [field]: `A pensão e os outros descontos passam em ${formatBRL(-netCents)} do que sobra do salário.`,
    },
  }
}
