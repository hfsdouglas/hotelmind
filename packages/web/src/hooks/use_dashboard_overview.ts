import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { dashboardService } from '@/api/dashboard.service'

/** Dashboard overview of `date` (`YYYY-MM-DD`); keeps the previous day while loading. */
export function useDashboardOverview(date: string) {
  return useQuery({
    queryKey: ['dashboard', 'overview', date],
    queryFn: () => dashboardService.getOverview({ date }),
    placeholderData: keepPreviousData,
  })
}
