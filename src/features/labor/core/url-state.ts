/**
 * O estado das páginas de férias, 13º, melhores datas e salário líquido na query da URL. A leitura nunca falha:
 * parte do padrão da página e aplica um parâmetro por vez, só quando o resultado continua válido.
 * A data de hoje chega de fora e só escolhe o padrão; o link gravado leva a data e o ano.
 * A exceção é o salário líquido, que não grava o ano: o link calcula sempre com a tabela atual.
 */
import { readCents, readText } from '@/shared/core/query'
import {
  addDays,
  compareDates,
  formatPlainDate,
  parsePlainDate,
  type PlainDate,
  type Weekday,
} from '@/shared/core/dates'
import {
  FULL_VACATION_DAYS,
  MAX_VACATION_START,
  MAX_YEAR,
  MIN_VACATION_START,
  MIN_YEAR,
  SOLD_DAYS,
  validateNetSalary,
  validatePlanner,
  validateThirteenth,
  validateVacation,
  workWeekError,
  type NetSalaryState,
  type PlannerState,
  type ThirteenthState,
  type ValidationResult,
  type VacationState,
} from './validation'
import {
  DEFAULT_WORK_WEEK,
  startRestriction,
  type VacationPeriod,
  type WorkWeek,
} from './vacation-rules'
import { DEFAULT_PROFILE, type WorkerProfile } from './worker-profile'

type Query = Readonly<Record<string, unknown>>

/** Os parâmetros em português, porque aparecem para quem recebe o link. */
export type UrlQuery = Record<string, string>

// CLT, art. 135: as férias são avisadas com pelo menos 30 dias de antecedência.
const NOTICE_DAYS = 30

// O líquido sugerido no modo inverso.
const DEFAULT_TARGET_NET_CENTS = 400_000

// Na ordem do `Weekday`: 0 é domingo.
const WEEKDAY_PARAMS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'] as const

function readInteger(value: unknown): number {
  const text = readText(value)

  return /^\d+$/.test(text) ? Number(text) : NaN
}

function readList(value: unknown): string[] {
  return readText(value).split(',').filter(Boolean)
}

/** Dias da semana sem repetição, ou `undefined` se faltar o parâmetro ou houver um desconhecido. */
function readWeekdays(value: unknown): Weekday[] | undefined {
  if (typeof value !== 'string') return undefined

  const names: readonly string[] = WEEKDAY_PARAMS
  const days = readList(value).map((name) => names.indexOf(name))

  return days.includes(-1) ? undefined : ([...new Set(days)].sort() as Weekday[])
}

function writeWeekdays(days: readonly Weekday[]): string {
  return days.map((day) => WEEKDAY_PARAMS[day]).join(',')
}

function writeWorkWeek({ paidRestDays, otherDaysOff }: WorkWeek): UrlQuery {
  return { repouso: writeWeekdays(paidRestDays), folgas: writeWeekdays(otherDaysOff) }
}

/** `folgas=` vazio quer dizer nenhuma outra folga; sem o parâmetro, vale o `fallback`. */
function readWorkWeek(query: Query, fallback: WorkWeek = DEFAULT_WORK_WEEK): WorkWeek {
  const paidRestDays = readWeekdays(query.repouso) ?? fallback.paidRestDays
  const otherDaysOff = readWeekdays(query.folgas) ?? fallback.otherDaysOff

  return { paidRestDays, otherDaysOff: otherDaysOff.filter((day) => !paidRestDays.includes(day)) }
}

function writeMoney(salaryCents: number, averageExtrasCents: number): UrlQuery {
  return { salario: writeReais(salaryCents), adicionais: writeReais(averageExtrasCents) }
}

function writeReais(cents: number): string {
  return String(cents / 100)
}

/** Aplica a mudança só se o estado continuar válido. */
function applier<State>(validate: (state: State) => ValidationResult<string>) {
  return (state: State, changes: Partial<State>): State => {
    const changed = { ...state, ...changes }

    return validate(changed).ok ? changed : state
  }
}

function assertValid(validation: ValidationResult<string>): void {
  if (!validation.ok) throw new RangeError('Only a valid state can be written to the URL.')
}

function clampYear(year: number): number {
  return Math.min(Math.max(year, MIN_YEAR), MAX_YEAR)
}

/** O primeiro dia depois do aviso de 30 dias, sem ficar antes da primeira data aceita. */
export function firstNoticedStart(today: PlainDate): PlainDate {
  const date = addDays(today, NOTICE_DAYS)

  return compareDates(date, MIN_VACATION_START) < 0 ? MIN_VACATION_START : date
}

/**
 * O primeiro dia permitido a partir do aviso de 30 dias, dentro do intervalo aceito. Só aceita uma
 * semana que passou pelo `workWeekError`: sem nenhum dia possível, a busca não terminaria.
 */
function defaultStart(today: PlainDate, workWeek: WorkWeek): PlainDate {
  let date = firstNoticedStart(today)

  // Folga na última data aceita para o dia permitido não passar dela.
  const latest = addDays(MAX_VACATION_START, -NOTICE_DAYS)
  if (compareDates(date, latest) > 0) date = latest

  while (startRestriction(date, workWeek) !== null) date = addDays(date, 1)

  return date
}

const applyVacation = applier(validateVacation)

export function serializeVacation(state: VacationState): UrlQuery {
  assertValid(validateVacation(state))

  return {
    ...writeMoney(state.salaryCents, state.averageExtrasCents),
    dependentes: String(state.dependents),
    ...writeWorkWeek(state.workWeek),
    inicio: formatPlainDate(state.start),
    dias: String(state.days),
    abono: state.soldDays > 0 ? '1' : '0',
    adiantar: state.advanceThirteenth ? '1' : '0',
  }
}

/**
 * O `profile` é o que a pessoa já digitou em outra página, e precisa ser válido; o que vier no
 * link ganha dele.
 */
export function parseVacation(
  query: Query,
  today: PlainDate,
  profile: WorkerProfile = DEFAULT_PROFILE,
): VacationState {
  let state: VacationState = {
    ...profile,
    start: defaultStart(today, profile.workWeek),
    days: FULL_VACATION_DAYS,
    soldDays: 0,
    advanceThirteenth: query.adiantar === '1',
  }

  state = applyVacation(state, { salaryCents: readCents(query.salario) })
  state = applyVacation(state, { averageExtrasCents: readCents(query.adicionais) })
  state = applyVacation(state, { dependents: readInteger(query.dependentes) })

  // A semana e o início entram juntos: o dia permitido depende das folgas.
  const workWeek = readWorkWeek(query, profile.workWeek)
  if (!workWeekError(workWeek)) {
    state = applyVacation(state, { workWeek, start: defaultStart(today, workWeek) })
  }

  const start = parsePlainDate(readText(query.inicio))
  if (start) state = applyVacation(state, { start })

  // Vender dias muda o total: sem `dias` válido, fica o descanso inteiro que sobrou.
  if (query.abono === '1') {
    state = applyVacation(state, { soldDays: SOLD_DAYS, days: FULL_VACATION_DAYS - SOLD_DAYS })
  }

  return applyVacation(state, { days: readInteger(query.dias) })
}

const applyThirteenth = applier(validateThirteenth)

export function serializeThirteenth(state: ThirteenthState): UrlQuery {
  assertValid(validateThirteenth(state))

  const { hiredOn, monthsLostToAbsences } = state

  return {
    ano: String(state.year),
    ...writeMoney(state.salaryCents, state.averageExtrasCents),
    dependentes: String(state.dependents),
    ...(hiredOn && { admissao: formatPlainDate(hiredOn) }),
    ...(monthsLostToAbsences.length > 0 && { faltas: monthsLostToAbsences.join(',') }),
    nasferias: state.firstPaidWithVacation ? '1' : '0',
  }
}

/** Como no `parseVacation`, o `profile` vem de outra página, e o link ganha dele. */
export function parseThirteenth(
  query: Query,
  today: PlainDate,
  profile: WorkerProfile = DEFAULT_PROFILE,
): ThirteenthState {
  let state: ThirteenthState = {
    year: clampYear(today.year),
    salaryCents: profile.salaryCents,
    averageExtrasCents: profile.averageExtrasCents,
    dependents: profile.dependents,
    hiredOn: null,
    monthsLostToAbsences: [],
    firstPaidWithVacation: query.nasferias === '1',
  }

  state = applyThirteenth(state, { year: readInteger(query.ano) })
  state = applyThirteenth(state, { salaryCents: readCents(query.salario) })
  state = applyThirteenth(state, { averageExtrasCents: readCents(query.adicionais) })
  state = applyThirteenth(state, { dependents: readInteger(query.dependentes) })
  state = applyThirteenth(state, { hiredOn: parsePlainDate(readText(query.admissao)) })

  const months = readList(query.faltas).map(readInteger)

  return applyThirteenth(state, {
    monthsLostToAbsences: [...new Set(months)].sort((a, b) => a - b),
  })
}

const applyPlanner = applier(validatePlanner)

export function serializePlanner(state: PlannerState): UrlQuery {
  assertValid(validatePlanner(state))

  const { localHolidays } = state

  return {
    ano: String(state.year),
    ...writeWorkWeek(state.workWeek),
    dias: String(state.daysToTake),
    periodos: state.periodDays.join(','),
    ...(localHolidays.length > 0 && { feriados: localHolidays.map(formatPlainDate).join(',') }),
    facultativos: state.countOptionalDays ? '1' : '0',
  }
}

/** O link de um período sugerido para a página de férias. */
export function vacationLinkQuery(
  { start, days }: VacationPeriod,
  workWeek: WorkWeek,
  daysToTake: number,
): UrlQuery {
  return {
    ...writeWorkWeek(workWeek),
    inicio: formatPlainDate(start),
    dias: String(days),
    // 20 dias é quem vendeu 10: sem o abono, a página de férias contaria com os 30.
    ...(daysToTake === FULL_VACATION_DAYS - SOLD_DAYS && { abono: '1' }),
  }
}

/**
 * Como no `parseVacation`, o `profile` vem de outra página, e o link ganha dele. Sem `ano`, abre no
 * ano do primeiro início que ainda dá para avisar.
 */
export function parsePlanner(
  query: Query,
  today: PlainDate,
  profile: WorkerProfile = DEFAULT_PROFILE,
): PlannerState {
  let state: PlannerState = {
    year: clampYear(firstNoticedStart(today).year),
    workWeek: profile.workWeek,
    daysToTake: FULL_VACATION_DAYS,
    periodDays: [FULL_VACATION_DAYS],
    localHolidays: [],
    countOptionalDays: query.facultativos === '1',
  }

  state = applyPlanner(state, { year: readInteger(query.ano) })
  state = applyPlanner(state, { workWeek: readWorkWeek(query, profile.workWeek) })

  // Total e divisão andam juntos; sem uma divisão que feche, fica o total num período só.
  const daysToTake = readInteger(query.dias)
  state = applyPlanner(state, { daysToTake, periodDays: [daysToTake] })
  state = applyPlanner(state, { periodDays: readList(query.periodos).map(readInteger) })

  // Um feriado ilegível ou de outro ano sai sozinho, sem derrubar os demais.
  for (const text of readList(query.feriados)) {
    const date = parsePlainDate(text)

    if (date && !state.localHolidays.some((other) => compareDates(other, date) === 0)) {
      state = applyPlanner(state, { localHolidays: [...state.localHolidays, date] })
    }
  }

  return state
}

const applyNetSalary = applier(validateNetSalary)

/** Grava só o valor do modo atual: o salário, ou o líquido desejado. */
export function serializeNetSalary(state: NetSalaryState): UrlQuery {
  assertValid(validateNetSalary(state))

  const amount: UrlQuery =
    state.mode === 'fromGross'
      ? { modo: 'bruto', salario: writeReais(state.salaryCents) }
      : { modo: 'liquido', liquido: writeReais(state.targetNetCents) }

  return {
    ...amount,
    adicionais: writeReais(state.averageExtrasCents),
    dependentes: String(state.dependents),
    pensao: writeReais(state.alimonyCents),
    transporte: writeReais(state.transitCostCents),
    outros: writeReais(state.otherDeductionsCents),
  }
}

/** Como no `parseVacation`, o `profile` vem de outra página, e o link ganha dele. */
export function parseNetSalary(
  query: Query,
  today: PlainDate,
  profile: WorkerProfile = DEFAULT_PROFILE,
): NetSalaryState {
  let state: NetSalaryState = {
    mode: query.modo === 'liquido' ? 'fromNet' : 'fromGross',
    year: clampYear(today.year),
    salaryCents: profile.salaryCents,
    targetNetCents: DEFAULT_TARGET_NET_CENTS,
    averageExtrasCents: profile.averageExtrasCents,
    dependents: profile.dependents,
    alimonyCents: 0,
    transitCostCents: 0,
    otherDeductionsCents: 0,
  }

  // O valor do outro modo não é validado, então nem é lido.
  state = applyNetSalary(
    state,
    state.mode === 'fromGross'
      ? { salaryCents: readCents(query.salario) }
      : { targetNetCents: readCents(query.liquido) },
  )
  state = applyNetSalary(state, { averageExtrasCents: readCents(query.adicionais) })
  state = applyNetSalary(state, { dependents: readInteger(query.dependentes) })

  // Os descontos vêm depois do salário, que decide se eles cabem.
  state = applyNetSalary(state, { alimonyCents: readCents(query.pensao) })
  state = applyNetSalary(state, { transitCostCents: readCents(query.transporte) })

  return applyNetSalary(state, { otherDeductionsCents: readCents(query.outros) })
}
