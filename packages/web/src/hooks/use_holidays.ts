import type { Holiday, HolidaysResponse } from '@hotelmind/contracts'
import { type UseQueryResult, useQueries } from '@tanstack/react-query'
import { useMemo } from 'react'
import { holidaysService } from '@/api/holidays.service'
import { index_holidays_by_date } from '@/lib/holidays'

function combine_holidays(
  results: UseQueryResult<HolidaysResponse>[]
): Map<string, Holiday> {
  return index_holidays_by_date(results.flatMap(r => r.data?.data ?? []))
}

/**
 * National holidays of every given year, indexed by `YYYY-MM-DD`. Each year
 * is fetched once per session (`['holidays', year]`, never stale, no retry).
 * Holidays are decoration only: while loading or on failure the map is empty,
 * with no toast.
 */
export function useHolidays(years: number[]): Map<string, Holiday> {
  const years_key = [...new Set(years)].sort((a, b) => a - b).join(',')
  const unique_years = useMemo(
    () => (years_key === '' ? [] : years_key.split(',').map(Number)),
    [years_key]
  )

  return useQueries({
    queries: unique_years.map(year => ({
      queryKey: ['holidays', year],
      queryFn: () => holidaysService.list(year),
      staleTime: Number.POSITIVE_INFINITY,
      retry: false,
    })),
    combine: combine_holidays,
  })
}
