import type { Holiday, HolidaysResponse } from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'

const BASE_URL = 'http://localhost:3000'

export const HOLIDAY_YEAR_INVALID_MESSAGE = 'Ano inválido.'
export const HOLIDAYS_UNAVAILABLE_MESSAGE =
  'Serviço de consulta de feriados indisponível no momento.'

/** Fixed-date national holidays (month-day → name), ordered by date. */
const FIXED_NATIONAL_HOLIDAYS: ReadonlyArray<[string, string]> = [
  ['01-01', 'Confraternização Universal'],
  ['04-21', 'Tiradentes'],
  ['05-01', 'Dia do Trabalho'],
  ['09-07', 'Independência do Brasil'],
  ['10-12', 'Nossa Senhora Aparecida'],
  ['11-02', 'Finados'],
  ['11-15', 'Proclamação da República'],
  ['11-20', 'Dia Nacional de Zumbi e da Consciência Negra'],
  ['12-25', 'Natal'],
]

/** National holidays the mock API returns for `year`, ordered by date. */
export function holidays_fixture(year: number): Holiday[] {
  return FIXED_NATIONAL_HOLIDAYS.map(([month_day, name]) => ({
    date: `${year}-${month_day}`,
    name,
    type: 'national',
  }))
}

/** Every year requested to the mock API, in order. */
export const holidays_requests: number[] = []

/** Clears the request log; call it before each Vitest test that reads it. */
export function reset_holidays_requests() {
  holidays_requests.length = 0
}

/** Override for specs: every `GET /holidays/:year` answers 503. */
export const holidays_unavailable_handler = http.get(
  `${BASE_URL}/holidays/:year`,
  ({ params }) => {
    holidays_requests.push(Number(params.year))
    return HttpResponse.json(
      { message: HOLIDAYS_UNAVAILABLE_MESSAGE },
      { status: 503 }
    )
  }
)

export const holidays_handlers = [
  http.get(`${BASE_URL}/holidays/:year`, ({ params }) => {
    const raw = String(params.year)
    const year = Number(raw)
    holidays_requests.push(year)
    if (!/^\d+$/.test(raw) || year < 1900 || year > 2199) {
      return HttpResponse.json(
        { message: HOLIDAY_YEAR_INVALID_MESSAGE },
        { status: 400 }
      )
    }
    const body: HolidaysResponse = { data: holidays_fixture(year) }
    return HttpResponse.json(body)
  }),
]
