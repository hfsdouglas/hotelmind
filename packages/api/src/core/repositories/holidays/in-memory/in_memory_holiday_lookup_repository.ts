import type { Holiday } from '@hotelmind/contracts'
import { HolidayServiceUnavailableError } from '@/core/errors/holiday_errors'
import type { IHolidayLookupRepository } from '@/core/repositories/holidays/holiday_lookup.repository'

/**
 * Test double of IHolidayLookupRepository: map year -> holidays,
 * unavailability flag and the years it was asked for.
 */
export class InMemoryHolidayLookupRepository
  implements IHolidayLookupRepository
{
  calls: number[] = []
  private readonly results = new Map<number, Holiday[]>()
  private unavailable = false

  set_result(year: number, holidays: Holiday[]): void {
    this.results.set(year, holidays)
  }

  set_unavailable(unavailable = true): void {
    this.unavailable = unavailable
  }

  async find_by_year(year: number): Promise<Holiday[] | null> {
    this.calls.push(year)
    if (this.unavailable) throw new HolidayServiceUnavailableError()
    const result = this.results.get(year)
    return result ? result.map(holiday => ({ ...holiday })) : null
  }
}
