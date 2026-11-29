import type { Holiday } from '@hotelmind/contracts'
import type { IHolidayLookupRepository } from '@/core/repositories/holidays/holiday_lookup.repository'
import { fetch_holidays } from '@/http/brasil_api/fetch_holidays'

export type HolidaysFetcher = (year: number) => Promise<Holiday[] | null>

/**
 * BrasilAPI with an in-process cache per year: national holidays of a year
 * never change, so each successful year is fetched once per instance.
 * Failures and unsupported years (null) are not cached.
 */
export class BrasilApiHolidayLookupRepository
  implements IHolidayLookupRepository
{
  private readonly cache = new Map<number, Holiday[]>()

  constructor(private readonly fetcher: HolidaysFetcher = fetch_holidays) {}

  async find_by_year(year: number): Promise<Holiday[] | null> {
    const cached = this.cache.get(year)
    if (cached) return cached.map(holiday => ({ ...holiday }))

    const holidays = await this.fetcher(year)
    if (holidays) this.cache.set(year, holidays)
    return holidays ? holidays.map(holiday => ({ ...holiday })) : null
  }
}
