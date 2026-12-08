import { describe, expect, it } from 'vitest'
import { formatBRL } from '@/shared/core/money'
import { vacationPay } from './vacation-pay'
import {
  holidaysOfPlan,
  newHolidayError,
  validateNetSalary,
  validatePlanner,
  validateProfile,
  validateThirteenth,
  validateVacation,
  type NetSalaryState,
  type PlannerState,
  type ThirteenthState,
  type ValidationResult,
  type VacationState,
} from './validation'
import { DEFAULT_WORK_WEEK } from './vacation-rules'
import { DEFAULT_PROFILE } from './worker-profile'

const date = (year: number, month: number, day: number) => ({ year, month, day })

const vacation: VacationState = {
  salaryCents: 500_000,
  averageExtrasCents: 0,
  dependents: 0,
  workWeek: DEFAULT_WORK_WEEK,
  start: date(2027, 6, 1),
  days: 30,
  soldDays: 0,
  advanceThirteenth: false,
}

const thirteenth: ThirteenthState = {
  year: 2026,
  salaryCents: 500_000,
  averageExtrasCents: 0,
  dependents: 0,
  hiredOn: null,
  monthsLostToAbsences: [],
  firstPaidWithVacation: false,
}

const planner: PlannerState = {
  year: 2027,
  workWeek: DEFAULT_WORK_WEEK,
  daysToTake: 30,
  periodDays: [30],
  localHolidays: [],
  countOptionalDays: false,
}

function errorsOf<F extends string>(result: ValidationResult<F>): Partial<Record<F, string>> {
  return result.ok ? {} : result.errors
}

describe('validateVacation', () => {
  const errors = (changes: Partial<VacationState>) =>
    errorsOf(validateVacation({ ...vacation, ...changes }))

  it('accepts a complete form', () => {
    expect(validateVacation(vacation)).toEqual({ ok: true })
  })

  it('returns every message at once', () => {
    expect(
      Object.keys(
        errors({ salaryCents: NaN, dependents: NaN, days: NaN, averageExtrasCents: NaN }),
      ),
    ).toEqual(['salaryCents', 'averageExtrasCents', 'dependents', 'days'])
  })

  it.each([10_000, 100_000_000])('accepts a salary of %i cents', (salaryCents) => {
    expect(errors({ salaryCents })).toEqual({})
  })

  it.each([9_999, 100_000_001, 500_000.5])('refuses a salary of %d cents', (salaryCents) => {
    expect(errors({ salaryCents }).salaryCents).toContain(formatBRL(10_000))
  })

  it.each([-1, 100_000_001])('refuses extras of %i cents', (averageExtrasCents) => {
    expect(errors({ averageExtrasCents }).averageExtrasCents).toContain('adicionais')
  })

  it.each([-1, 21, 1.5])('refuses %d dependents', (dependents) => {
    expect(errors({ dependents }).dependents).toContain('0 a 20')
  })

  it('requires a paid rest day', () => {
    const workWeek = { paidRestDays: [], otherDaysOff: [] }

    expect(errors({ workWeek }).workWeek).toContain('repouso')
  })

  it('refuses a week that leaves no day to start, without blaming the date', () => {
    const workWeek = { paidRestDays: [0, 3, 5] as const, otherDaysOff: [] }

    expect(Object.keys(errors({ workWeek }))).toEqual(['workWeek'])
  })

  it('gives the reason why a day is refused', () => {
    expect(errors({ start: date(2027, 5, 7) }).start).toBe(
      'Não pode começar na sexta: o domingo (repouso) é daqui a 2 dias.',
    )
  })

  it.each([date(2026, 1, 2), date(2036, 1, 7)])(
    'refuses a start outside the range: %o',
    (start) => {
      expect(errors({ start }).start).toContain('05/01/2026')
    },
  )

  it('accepts the first start of the range, which the calculation can handle', () => {
    const state = { ...vacation, start: date(2026, 1, 5) }

    expect(validateVacation(state)).toEqual({ ok: true })
    expect(() => vacationPay(state)).not.toThrow()
  })

  it.each([5, 9, 14, 16, 25, 30])('accepts %i days out of 30', (days) => {
    expect(errors({ days })).toEqual({})
  })

  it.each([4, 26, 29])('refuses %i days, which no split allows', (days) => {
    expect(errors({ days }).days).toContain('14 ou mais')
  })

  it.each([0, 31, 9.5])('refuses %d days', (days) => {
    expect(errors({ days }).days).toContain('1 a 30')
  })

  it.each([5, 6, 14, 15, 20])('accepts %i days after selling 10', (days) => {
    expect(errors({ days, soldDays: 10 })).toEqual({})
  })

  it.each([7, 13, 16])('refuses %i days after selling 10', (days) => {
    expect(errors({ days, soldDays: 10 }).days).toContain('de 20')
  })

  it('does not accept more than 20 days after selling 10', () => {
    expect(errors({ days: 21, soldDays: 10 }).days).toContain('1 a 20')
  })

  it('sells ten days or none', () => {
    expect(errors({ soldDays: 5 })).toEqual({ soldDays: 'O abono é de 10 dias, ou nenhum.' })
  })
})

describe('validateThirteenth', () => {
  const errors = (changes: Partial<ThirteenthState>) =>
    errorsOf(validateThirteenth({ ...thirteenth, ...changes }))

  it('accepts a complete form', () => {
    expect(validateThirteenth(thirteenth)).toEqual({ ok: true })
    expect(errors({ hiredOn: date(2026, 3, 10), monthsLostToAbsences: [5, 8] })).toEqual({})
  })

  it.each([2025, 2036, NaN])('refuses the year %d', (year) => {
    expect(errors({ year }).year).toBe('Escolha um ano de 2026 a 2035.')
  })

  it.each([date(2025, 12, 31), date(2027, 1, 1)])('refuses an admission on %o', (hiredOn) => {
    expect(errors({ hiredOn }).hiredOn).toContain('2026')
  })

  it.each([[[0]], [[13]], [[3, 3]]])('refuses the months %j', (monthsLostToAbsences) => {
    expect(errors({ monthsLostToAbsences })).toHaveProperty('monthsLostToAbsences')
  })
})

describe('validatePlanner', () => {
  const errors = (changes: Partial<PlannerState>) =>
    errorsOf(validatePlanner({ ...planner, ...changes }))

  it('accepts a complete form', () => {
    expect(validatePlanner(planner)).toEqual({ ok: true })
    expect(errors({ periodDays: [14, 8, 8], localHolidays: [date(2028, 12, 31)] })).toEqual({})
    expect(errors({ daysToTake: 8, periodDays: [8] })).toEqual({})
  })

  it('refuses a total that the law does not give', () => {
    expect(Object.keys(errors({ daysToTake: 25, periodDays: [25] }))).toEqual(['daysToTake'])
  })

  it('explains what is wrong with the split', () => {
    expect(errors({ periodDays: [10, 10, 10] }).periodDays).toContain('14 dias')
  })

  it.each([[[]], [[NaN]], [[31]]])('asks for the days of each period: %j', (periodDays) => {
    expect(errors({ periodDays }).periodDays).toBe('Informe os dias de cada período.')
  })

  it.each([date(2026, 12, 31), date(2029, 1, 1)])('refuses a local holiday on %o', (holiday) => {
    expect(errors({ localHolidays: [holiday] }).localHolidays).toContain('2027 ou 2028')
  })

  it('limits the number of local holidays', () => {
    const localHolidays = Array.from({ length: 21 }, (_, index) => date(2027, 1, index + 1))

    expect(errors({ localHolidays }).localHolidays).toContain('até 20')
  })

  it('checks the year and the work week', () => {
    const workWeek = { paidRestDays: [], otherDaysOff: [] }

    expect(Object.keys(errors({ year: 2025, workWeek }))).toEqual(['year', 'workWeek'])
  })
})

describe('newHolidayError', () => {
  const holiday = date(2027, 1, 25)

  it('accepts a new date of the year or of the next one', () => {
    expect(newHolidayError(holiday, [], 2027)).toBeUndefined()
    expect(newHolidayError(date(2028, 1, 25), [holiday], 2027)).toBeUndefined()
  })

  it.each([
    [null, [], 'Informe a data'],
    [holiday, [holiday], 'já está na lista'],
    [date(2029, 1, 25), [], '2027 ou 2028'],
  ])('refuses %o', (day, holidays, message) => {
    expect(newHolidayError(day, holidays, 2027)).toContain(message)
  })
})

describe('holidaysOfPlan', () => {
  it('keeps the dates of the year and of the next one', () => {
    const holidays = [date(2026, 1, 25), date(2027, 1, 25), date(2028, 1, 25), date(2029, 1, 25)]

    expect(holidaysOfPlan(holidays, 2027)).toEqual([date(2027, 1, 25), date(2028, 1, 25)])
  })
})

describe('validateProfile', () => {
  it('accepts the default profile', () => {
    expect(validateProfile(DEFAULT_PROFILE)).toEqual({ ok: true })
  })

  it('reports every field at once', () => {
    const result = validateProfile({
      salaryCents: 0,
      averageExtrasCents: -1,
      dependents: 21,
      workWeek: { paidRestDays: [], otherDaysOff: [] },
    })

    expect(!result.ok && Object.keys(result.errors)).toEqual([
      'salaryCents',
      'averageExtrasCents',
      'dependents',
      'workWeek',
    ])
  })
})

describe('validateNetSalary', () => {
  const state: NetSalaryState = {
    mode: 'fromGross',
    year: 2026,
    salaryCents: 300_000,
    targetNetCents: 400_000,
    averageExtrasCents: 0,
    dependents: 0,
    alimonyCents: 0,
    transitCostCents: 0,
    otherDeductionsCents: 0,
  }

  const errors = (changes: Partial<NetSalaryState>) =>
    errorsOf(validateNetSalary({ ...state, ...changes }))

  it('accepts a complete form in both modes', () => {
    expect(validateNetSalary(state)).toEqual({ ok: true })
    expect(validateNetSalary({ ...state, mode: 'fromNet' })).toEqual({ ok: true })
  })

  it('returns every field message at once', () => {
    const empty = {
      salaryCents: NaN,
      averageExtrasCents: NaN,
      dependents: NaN,
      alimonyCents: NaN,
      transitCostCents: NaN,
      otherDeductionsCents: NaN,
    }

    expect(Object.keys(errors(empty))).toEqual(Object.keys(empty))
  })

  it.each(['alimonyCents', 'transitCostCents', 'otherDeductionsCents'] as const)(
    'limits %s',
    (field) => {
      expect(errors({ [field]: -1 })[field]).toContain(formatBRL(0))
      expect(errors({ mode: 'fromNet', [field]: 100_000_001 })[field]).toContain(
        formatBRL(100_000_000),
      )
    },
  )

  it('checks only the amount of the current mode', () => {
    expect(errors({ targetNetCents: NaN })).toEqual({})
    expect(errors({ mode: 'fromNet', salaryCents: NaN })).toEqual({})
    expect(errors({ mode: 'fromNet', targetNetCents: NaN }).targetNetCents).toContain('receber')
    expect(errors({ mode: 'fromNet', targetNetCents: 9_999 }).targetNetCents).toContain(
      formatBRL(10_000),
    )
  })

  // R$ 3.000,00 menos R$ 248,60 de INSS deixam R$ 2.751,40.
  it('accepts deductions that take the whole salary', () => {
    expect(errors({ otherDeductionsCents: 275_140 })).toEqual({})
  })

  it('refuses a negative net, saying by how much', () => {
    expect(errors({ otherDeductionsCents: 275_141 })).toEqual({
      otherDeductionsCents: expect.stringContaining(formatBRL(1)),
    })
    expect(errors({ alimonyCents: 280_000 })).toEqual({
      alimonyCents: expect.stringContaining(formatBRL(4_860)),
    })
  })

  it('accepts any deduction when starting from the net', () => {
    expect(errors({ mode: 'fromNet', otherDeductionsCents: 5_000_000 })).toEqual({})
  })
})
