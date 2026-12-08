import { describe, expect, it } from 'vitest'
import {
  parseNetSalary,
  parsePlanner,
  parseThirteenth,
  parseVacation,
  serializeNetSalary,
  serializePlanner,
  serializeThirteenth,
  serializeVacation,
  vacationLinkQuery,
} from './url-state'
import {
  validateNetSalary,
  validatePlanner,
  validateThirteenth,
  validateVacation,
} from './validation'

const date = (year: number, month: number, day: number) => ({ year, month, day })

// Segunda-feira: 30 dias depois é 06/01/2027, uma quarta.
const today = date(2026, 12, 7)

describe('vacation', () => {
  const defaults = parseVacation({}, today)
  const parse = (query: Record<string, unknown>) => parseVacation(query, today)

  const query = {
    salario: '6000.5',
    adicionais: '300',
    dependentes: '2',
    repouso: 'dom',
    folgas: 'sab',
    inicio: '2027-06-01',
    dias: '14',
    abono: '0',
    adiantar: '1',
  }

  it('opens with a valid state, starting after the 30 days of notice', () => {
    expect(defaults).toEqual({
      salaryCents: 500_000,
      averageExtrasCents: 0,
      dependents: 0,
      workWeek: { paidRestDays: [0], otherDaysOff: [6] },
      start: date(2027, 1, 6),
      days: 30,
      soldDays: 0,
      advanceThirteenth: false,
    })
    expect(validateVacation(defaults)).toEqual({ ok: true })
  })

  it('skips refused days when choosing the default start', () => {
    // 30 dias depois de 09/12/2026 é sexta, 08/01/2027.
    expect(parseVacation({}, date(2026, 12, 9)).start).toEqual(date(2027, 1, 11))
  })

  it.each([date(2020, 1, 1), date(2040, 1, 1)])('keeps the default in range on %o', (day) => {
    expect(validateVacation(parseVacation({}, day))).toEqual({ ok: true })
  })

  const profile = {
    salaryCents: 720_000,
    averageExtrasCents: 15_000,
    dependents: 1,
    workWeek: { paidRestDays: [1], otherDaysOff: [2] },
  } as const

  it('starts from the profile of the person when the link says nothing', () => {
    const state = parseVacation({}, today, profile)

    expect(state).toMatchObject(profile)
    expect(validateVacation(state)).toEqual({ ok: true })
  })

  it('lets the link win over the profile', () => {
    const state = parseVacation({ salario: '3000', repouso: 'dom', folgas: '' }, today, profile)

    expect(state).toMatchObject({
      salaryCents: 300_000,
      dependents: 1,
      workWeek: { paidRestDays: [0], otherDaysOff: [] },
    })
  })

  it('reads and writes a whole link', () => {
    const state = parse(query)

    expect(state).toEqual({
      salaryCents: 600_050,
      averageExtrasCents: 30_000,
      dependents: 2,
      workWeek: { paidRestDays: [0], otherDaysOff: [6] },
      start: date(2027, 6, 1),
      days: 14,
      soldDays: 0,
      advanceThirteenth: true,
    })
    expect(serializeVacation(state)).toEqual(query)
  })

  it('ignores invalid parameters one at a time', () => {
    const invalid = {
      salario: '1',
      adicionais: 'x',
      dependentes: '99',
      repouso: 'xyz',
      folgas: ['sab', 'dom'],
      inicio: '2027-02-30',
      dias: '27',
      abono: 'sim',
      adiantar: 'sim',
    }

    expect(parse(invalid)).toEqual(defaults)
    expect(parse({ ...invalid, salario: '3000' }).salaryCents).toBe(300_000)
  })

  it('falls back to the default start for a refused day', () => {
    expect(parse({ inicio: '2027-05-07' }).start).toEqual(defaults.start)
  })

  it('chooses the default start for the week of the link', () => {
    // Sem folga no sábado e com repouso na sexta, a quarta 06/01 passa a ser vedada.
    const state = parse({ repouso: 'sex', folgas: '' })

    expect(state.workWeek).toEqual({ paidRestDays: [5], otherDaysOff: [] })
    expect(state.start).toEqual(date(2027, 1, 9))
  })

  it('reads an empty list of days off and drops the ones that are rest days', () => {
    expect(parse({ folgas: '' }).workWeek.otherDaysOff).toEqual([])
    expect(parse({ repouso: 'sab,dom', folgas: 'sab,sab' }).workWeek).toEqual({
      paidRestDays: [0, 6],
      otherDaysOff: [],
    })
  })

  it('keeps the default week when the link leaves no day to start', () => {
    expect(parse({ repouso: 'dom,qua,sex' }).workWeek).toEqual(defaults.workWeek)
    expect(parse({ repouso: '' }).workWeek).toEqual(defaults.workWeek)
  })

  it('sells ten days and fits the rest to the 20 left', () => {
    expect(parse({ abono: '1' })).toMatchObject({ soldDays: 10, days: 20 })
    expect(parse({ abono: '1', dias: '15' })).toMatchObject({ soldDays: 10, days: 15 })
    expect(parse({ abono: '1', dias: '30' })).toMatchObject({ soldDays: 10, days: 20 })
  })

  it('only writes a valid state', () => {
    expect(() => serializeVacation({ ...defaults, days: 27 })).toThrow(RangeError)
  })
})

describe('thirteenth salary', () => {
  const defaults = parseThirteenth({}, today)
  const parse = (query: Record<string, unknown>) => parseThirteenth(query, today)

  it('starts from the profile of another page, which the link overrides', () => {
    const profile = {
      salaryCents: 800_000,
      averageExtrasCents: 10_000,
      dependents: 1,
      workWeek: { paidRestDays: [0 as const], otherDaysOff: [] },
    }

    const state = parseThirteenth({ dependentes: '3' }, today, profile)

    expect(state).toMatchObject({ salaryCents: 800_000, averageExtrasCents: 10_000, dependents: 3 })
    expect(state).not.toHaveProperty('workWeek')
  })

  const query = {
    ano: '2027',
    salario: '6000',
    adicionais: '0',
    dependentes: '1',
    admissao: '2027-03-10',
    faltas: '5,11',
    nasferias: '1',
  }

  it('opens in the current year', () => {
    expect(defaults.year).toBe(2026)
    expect(validateThirteenth(defaults)).toEqual({ ok: true })
    expect(parseThirteenth({}, date(2020, 1, 1)).year).toBe(2026)
  })

  it('reads and writes a whole link', () => {
    const state = parse(query)

    expect(state).toEqual({
      year: 2027,
      salaryCents: 600_000,
      averageExtrasCents: 0,
      dependents: 1,
      hiredOn: date(2027, 3, 10),
      monthsLostToAbsences: [5, 11],
      firstPaidWithVacation: true,
    })
    expect(serializeThirteenth(state)).toEqual(query)
  })

  it('leaves out an empty admission and an empty list of months', () => {
    expect(serializeThirteenth(defaults)).toEqual({
      ano: '2026',
      salario: '5000',
      adicionais: '0',
      dependentes: '0',
      nasferias: '0',
    })
  })

  it('ignores invalid and out of range parameters', () => {
    const invalid = {
      ano: '2025',
      salario: '-1',
      adicionais: '2000000',
      dependentes: '1.5',
      admissao: '2025-03-10',
      faltas: '3,13',
    }

    expect(parse(invalid)).toEqual(defaults)
  })

  it('sorts the months and removes repeated ones', () => {
    expect(parse({ faltas: '11,5,11' }).monthsLostToAbsences).toEqual([5, 11])
  })

  it('only writes a valid state', () => {
    expect(() => serializeThirteenth({ ...defaults, year: 2025 })).toThrow(RangeError)
  })
})

describe('vacation planner', () => {
  const defaults = parsePlanner({}, today)
  const parse = (query: Record<string, unknown>) => parsePlanner(query, today)

  const query = {
    ano: '2027',
    repouso: 'dom',
    folgas: 'sab',
    dias: '30',
    periodos: '14,8,8',
    feriados: '2027-01-25,2027-07-09',
    facultativos: '1',
  }

  it('opens with the whole vacation in one period', () => {
    expect(defaults).toMatchObject({ daysToTake: 30, periodDays: [30] })
    expect(validatePlanner(defaults)).toEqual({ ok: true })
  })

  it.each([
    [date(2026, 12, 7), 2027],
    [date(2026, 11, 7), 2026],
    [date(2020, 1, 1), 2026],
    [date(2040, 1, 1), 2035],
  ])('opens in the year of the first start that can still be announced (%o)', (day, year) => {
    expect(parsePlanner({}, day).year).toBe(year)
  })

  it('takes the week of another page, which the link overrides', () => {
    const profile = {
      salaryCents: 800_000,
      averageExtrasCents: 0,
      dependents: 0,
      workWeek: { paidRestDays: [1 as const], otherDaysOff: [2 as const] },
    }

    expect(parsePlanner({}, today, profile).workWeek).toEqual(profile.workWeek)
    expect(parsePlanner({ folgas: 'qua' }, today, profile).workWeek).toEqual({
      paidRestDays: [1],
      otherDaysOff: [3],
    })
  })

  it('reads and writes a whole link', () => {
    const state = parse(query)

    expect(state).toMatchObject({
      year: 2027,
      daysToTake: 30,
      periodDays: [14, 8, 8],
      localHolidays: [date(2027, 1, 25), date(2027, 7, 9)],
      countOptionalDays: true,
    })
    expect(serializePlanner(state)).toEqual(query)
  })

  it('leaves out an empty list of holidays', () => {
    expect(serializePlanner(defaults)).not.toHaveProperty('feriados')
  })

  it('puts the total in one period when the split does not add up', () => {
    expect(parse({ dias: '20', periodos: '14,8' })).toMatchObject({
      daysToTake: 20,
      periodDays: [20],
    })
  })

  it('ignores an unknown total and an invalid year', () => {
    expect(parse({ ano: '1999', dias: '25', periodos: 'a,b' })).toEqual(defaults)
  })

  it('drops only the bad holidays', () => {
    const feriados = '2027-01-25,x,2030-01-01,2027-01-25'

    expect(parse({ ano: '2027', feriados }).localHolidays).toEqual([date(2027, 1, 25)])
  })

  it('only writes a valid state', () => {
    expect(() => serializePlanner({ ...defaults, periodDays: [] })).toThrow(RangeError)
  })
})

describe('vacationLinkQuery', () => {
  const workWeek = { paidRestDays: [0 as const], otherDaysOff: [6 as const] }
  const period = { start: date(2027, 1, 4), days: 14 }

  it.each([
    [30, 0],
    [20, 10],
  ])('opens the period on the vacation page, with %i days to take', (daysToTake, soldDays) => {
    const link = vacationLinkQuery(period, workWeek, daysToTake)

    expect(parseVacation(link, today)).toMatchObject({ ...period, workWeek, soldDays })
  })
})

describe('net salary', () => {
  const defaults = parseNetSalary({}, today)
  const parse = (query: Record<string, unknown>) => parseNetSalary(query, today)

  const query = {
    modo: 'bruto',
    salario: '10000',
    adicionais: '250.5',
    dependentes: '1',
    pensao: '1500',
    transporte: '200',
    outros: '350',
  }

  it('opens from the gross salary, with no deductions', () => {
    expect(defaults).toEqual({
      mode: 'fromGross',
      year: 2026,
      salaryCents: 500_000,
      targetNetCents: 400_000,
      averageExtrasCents: 0,
      dependents: 0,
      alimonyCents: 0,
      transitCostCents: 0,
      otherDeductionsCents: 0,
    })
    expect(validateNetSalary(defaults)).toEqual({ ok: true })
  })

  it.each([
    [date(2020, 1, 1), 2026],
    [date(2027, 1, 1), 2027],
    [date(2040, 1, 1), 2035],
  ])('calculates with the year of %o', (day, year) => {
    expect(parseNetSalary({}, day).year).toBe(year)
  })

  it('starts from the profile of another page, which the link overrides', () => {
    const profile = {
      salaryCents: 800_000,
      averageExtrasCents: 10_000,
      dependents: 1,
      workWeek: { paidRestDays: [0 as const], otherDaysOff: [] },
    }

    const state = parseNetSalary({ dependentes: '3' }, today, profile)

    expect(state).toMatchObject({ salaryCents: 800_000, averageExtrasCents: 10_000, dependents: 3 })
    expect(state).not.toHaveProperty('workWeek')
  })

  it('reads and writes a whole link', () => {
    const state = parse(query)

    expect(state).toMatchObject({
      mode: 'fromGross',
      salaryCents: 1_000_000,
      averageExtrasCents: 25_050,
      dependents: 1,
      alimonyCents: 150_000,
      transitCostCents: 20_000,
      otherDeductionsCents: 35_000,
    })
    expect(serializeNetSalary(state)).toEqual(query)
  })

  it('writes the wanted net instead of the salary in the inverse mode', () => {
    const inverse = { ...query, modo: 'liquido', liquido: '4515', salario: undefined }
    const state = parse(inverse)

    expect(state).toMatchObject({ mode: 'fromNet', targetNetCents: 451_500 })
    expect(serializeNetSalary(state)).toEqual({ ...inverse })
    expect(serializeNetSalary(state)).not.toHaveProperty('salario')
  })

  it('does not read the amount of the other mode', () => {
    expect(parse({ liquido: '9000' }).targetNetCents).toBe(400_000)
    expect(parse({ modo: 'liquido', salario: 'x' }).salaryCents).toBe(500_000)
  })

  it('ignores invalid and out of range parameters', () => {
    const invalid = {
      modo: 'outro',
      salario: '1',
      adicionais: 'x',
      dependentes: '99',
      pensao: '-1',
      transporte: '2000000',
      outros: ['1', '2'],
    }

    expect(parse(invalid)).toEqual(defaults)
    expect(parse({ modo: 'liquido', liquido: '50' }).targetNetCents).toBe(400_000)
  })

  it('drops only the deduction that does not fit in the salary', () => {
    const state = parse({ salario: '3000', pensao: '1000', transporte: '100', outros: '9000' })

    expect(state).toMatchObject({
      alimonyCents: 100_000,
      transitCostCents: 10_000,
      otherDeductionsCents: 0,
    })
  })

  it('only writes a valid state', () => {
    expect(() => serializeNetSalary({ ...defaults, salaryCents: NaN })).toThrow(RangeError)
  })
})
