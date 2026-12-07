import { addDays, diffInDays, type PlainDate } from '@/shared/core/dates'

export interface Holiday {
  readonly date: PlainDate
  readonly name: string
  readonly legalBasis: string
}

/** Dia em que muita empresa não abre, mas que a lei não trata como feriado. */
export interface OptionalDay {
  readonly date: PlainDate
  readonly name: string
}

interface FixedHoliday {
  month: number
  day: number
  name: string
  legalBasis: string
  /** Primeiro ano, quando a lei é mais nova que o `FIRST_YEAR`. */
  since?: number
}

/** A partir daqui vale a lista atual: a Lei 10.607, de dezembro de 2002, incluiu o Finados. */
const FIRST_YEAR = 2003

// https://www.planalto.gov.br/ccivil_03/leis/l0662.htm
const LAW_662 = 'Lei 662/1949'
// https://www.planalto.gov.br/ccivil_03/leis/l6802.htm
const LAW_6802 = 'Lei 6.802/1980'
// https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14759.htm
const LAW_14759 = 'Lei 14.759/2023'

const FIXED_HOLIDAYS: readonly FixedHoliday[] = [
  { month: 1, day: 1, name: 'Confraternização Universal', legalBasis: LAW_662 },
  { month: 4, day: 21, name: 'Tiradentes', legalBasis: LAW_662 },
  { month: 5, day: 1, name: 'Dia do Trabalho', legalBasis: LAW_662 },
  { month: 9, day: 7, name: 'Independência do Brasil', legalBasis: LAW_662 },
  { month: 10, day: 12, name: 'Nossa Senhora Aparecida', legalBasis: LAW_6802 },
  { month: 11, day: 2, name: 'Finados', legalBasis: LAW_662 },
  { month: 11, day: 15, name: 'Proclamação da República', legalBasis: LAW_662 },
  {
    month: 11,
    day: 20,
    name: 'Dia Nacional de Zumbi e da Consciência Negra',
    legalBasis: LAW_14759,
    since: 2024,
  },
  { month: 12, day: 25, name: 'Natal', legalBasis: LAW_662 },
]

/**
 * Pela Lei 9.093/1995 é feriado religioso, declarado por cada município; o app segue a portaria
 * federal de cada ano, que a lista entre os feriados nacionais.
 * https://www.gov.br/gestao/pt-br/assuntos/noticias/2025/dezembro/confira-o-calendario-oficial-de-feriados-nacionais-e-pontos-facultativos-em-2026
 */
const GOOD_FRIDAY = { daysFromEaster: -2, name: 'Paixão de Cristo', legalBasis: 'Portaria federal' }

const OPTIONAL_DAYS = [
  { daysFromEaster: -48, name: 'Carnaval' },
  { daysFromEaster: -47, name: 'Carnaval' },
  { daysFromEaster: -46, name: 'Quarta-feira de Cinzas' },
  { daysFromEaster: 60, name: 'Corpus Christi' },
] as const

function assertYear(year: number, first: number): void {
  if (!Number.isInteger(year) || year < first) {
    throw new RangeError(`year must be an integer from ${first} on, got ${year}`)
  }
}

/**
 * Domingo de Páscoa pelo algoritmo de Meeus (calendário gregoriano, de 1583 em diante): o primeiro
 * domingo depois da primeira lua cheia eclesiástica a partir de 21 de março.
 */
export function easterSunday(year: number): PlainDate {
  assertYear(year, 1583)

  const goldenNumber = year % 19
  const century = Math.floor(year / 100)
  const yearOfCentury = year % 100
  const lunarCorrection = Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3)
  const epact = (19 * goldenNumber + century - Math.floor(century / 4) - lunarCorrection + 15) % 30
  const toSunday =
    (32 + 2 * (century % 4) + 2 * Math.floor(yearOfCentury / 4) - epact - (yearOfCentury % 4)) % 7
  const lateMoon = Math.floor((goldenNumber + 11 * epact + 22 * toSunday) / 451)
  const marchBased = epact + toSunday - 7 * lateMoon + 114

  return { year, month: Math.floor(marchBased / 31), day: (marchBased % 31) + 1 }
}

/** Feriados nacionais do ano, em ordem de data. Estaduais e municipais não entram. */
export function nationalHolidays(year: number): Holiday[] {
  assertYear(year, FIRST_YEAR)

  const fixed = FIXED_HOLIDAYS.filter(({ since = FIRST_YEAR }) => year >= since).map(
    ({ month, day, name, legalBasis }) => ({ date: { year, month, day }, name, legalBasis }),
  )
  const { daysFromEaster, name, legalBasis } = GOOD_FRIDAY
  const goodFriday = { date: addDays(easterSunday(year), daysFromEaster), name, legalBasis }

  return [...fixed, goodFriday].sort((a, b) => diffInDays(b.date, a.date))
}

/** O feriado nacional desse dia, se houver. */
export function holidayOn(date: PlainDate): Holiday | undefined {
  return nationalHolidays(date.year).find((holiday) => diffInDays(holiday.date, date) === 0)
}

/** Carnaval, Quarta-feira de Cinzas e Corpus Christi, que quem usa decide se conta como folga. */
export function optionalDays(year: number): OptionalDay[] {
  assertYear(year, FIRST_YEAR)

  const easter = easterSunday(year)

  return OPTIONAL_DAYS.map(({ daysFromEaster, name }) => ({
    date: addDays(easter, daysFromEaster),
    name,
  }))
}
