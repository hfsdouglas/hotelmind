import type { Holiday } from '@hotelmind/contracts'
import { HolidayServiceUnavailableError } from '@/core/errors/holiday_errors'

/**
 * Test double of `fetch_holidays` (BrasilAPI): map year -> holidays,
 * unavailability flag and the years it was asked for.
 */
export class FakeHolidaysFetcher {
  calls: number[] = []
  private readonly results = new Map<number, Holiday[]>()
  private unavailable = false

  set_result(year: number, holidays: Holiday[]): void {
    this.results.set(year, holidays)
  }

  set_unavailable(unavailable = true): void {
    this.unavailable = unavailable
  }

  async fetch(year: number): Promise<Holiday[] | null> {
    this.calls.push(year)
    if (this.unavailable) throw new HolidayServiceUnavailableError()
    const result = this.results.get(year)
    return result ? result.map(holiday => ({ ...holiday })) : null
  }
}
