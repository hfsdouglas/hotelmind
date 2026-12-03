import type { Holiday } from '@hotelmind/contracts'
import { HolidayServiceUnavailableError } from '@/core/errors/holiday_errors'
import {
  BrasilApiError,
  type BrasilApiProvider,
  brasil_api,
} from '@/lib/brasil_api'
import type { BrasilApiHoliday } from './brasil_api_holiday_types'

/** BrasilAPI answers 400 (no year) or 404 (year outside 1900-2199). */
const UNSUPPORTED_STATUSES = new Set([400, 404])

/** Small static payload: the provider defaults (3 s, one retry) fit. */
const REQUEST_OPTIONS = { timeout_ms: 3000, retries: 1 }

/**
 * `GET /feriados/v1/{year}` mapped to national holidays. Returns null when the
 * year is not supported (400/404) and throws HolidayServiceUnavailableError on
 * any other failure (5xx, timeout, network), never a 500 in our API.
 */
export async function fetch_holidays(
  year: number,
  provider: BrasilApiProvider = brasil_api
): Promise<Holiday[] | null> {
  let holidays: BrasilApiHoliday[]
  try {
    holidays = await provider.get<BrasilApiHoliday[]>(
      `/feriados/v1/${year}`,
      REQUEST_OPTIONS
    )
  } catch (error) {
    if (
      error instanceof BrasilApiError &&
      error.status !== null &&
      UNSUPPORTED_STATUSES.has(error.status)
    ) {
      return null
    }
    throw new HolidayServiceUnavailableError()
  }
  if (!Array.isArray(holidays)) throw new HolidayServiceUnavailableError()
  return holidays.map(holiday => ({
    date: holiday.date,
    name: holiday.name,
    type: holiday.type,
  }))
}
