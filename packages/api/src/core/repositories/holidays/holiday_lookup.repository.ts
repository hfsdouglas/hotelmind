import type { Holiday } from '@hotelmind/contracts'

/**
 * National holidays lookup (public data, never tenant data). Swapping the
 * provider means a new implementation of this interface and a new alias in
 * `core/repositories/index.ts`.
 */
export interface IHolidayLookupRepository {
  /**
   * Holidays of the year. Returns null when the provider does not support
   * the year and throws HolidayServiceUnavailableError when it is unavailable.
   */
  find_by_year(year: number): Promise<Holiday[] | null>
}
