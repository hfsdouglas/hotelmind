import type { Holiday } from '@hotelmind/contracts'
import { HolidayYearInvalidError } from '@/core/errors/holiday_errors'
import type { IHolidayLookupRepository } from '@/core/repositories/holidays/holiday_lookup.repository'

const MIN_YEAR = 1900
const MAX_YEAR = 2199

/**
 * National holidays of a year, ordered by date. Throws HolidayYearInvalidError
 * (outside 1900-2199 or unsupported by the provider) or
 * HolidayServiceUnavailableError.
 */
export class ListHolidaysUseCase {
  constructor(private readonly holiday_lookup: IHolidayLookupRepository) {}

  async execute(year: number): Promise<Holiday[]> {
    if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
      throw new HolidayYearInvalidError()
    }

    const holidays = await this.holiday_lookup.find_by_year(year)
    if (!holidays) throw new HolidayYearInvalidError()

    return holidays
      .map(pick_holiday)
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  }
}

/** Explicit projection: only the public Holiday keys. */
function pick_holiday(holiday: Holiday): Holiday {
  return { date: holiday.date, name: holiday.name, type: holiday.type }
}
