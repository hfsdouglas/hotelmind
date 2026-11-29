import type { Holiday } from '@hotelmind/contracts'

/**
 * Local date as `YYYY-MM-DD`. Never goes through `toISOString` (UTC), which
 * shifts the day in negative offsets such as UTC-3.
 */
export function to_iso_date(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Every local year touched by the range, ascending (inclusive bounds). */
export function years_in_range(start: Date, end: Date): number[] {
  const first = Math.min(start.getFullYear(), end.getFullYear())
  const last = Math.max(start.getFullYear(), end.getFullYear())
  const years: number[] = []
  for (let year = first; year <= last; year++) years.push(year)
  return years
}

/** `YYYY-MM-DD` → holiday, for O(1) lookup while rendering calendar days. */
export function index_holidays_by_date(
  holidays: readonly Holiday[]
): Map<string, Holiday> {
  return new Map(holidays.map(holiday => [holiday.date, holiday]))
}
