import type {
  DashboardOverview,
  DashboardOverviewParams,
} from '@hotelmind/contracts'
import { api } from '@/lib/axios'

export const dashboardService = {
  getOverview: (params?: DashboardOverviewParams) =>
    api
      .get<DashboardOverview>('/dashboard/overview', { params })
      .then(r => r.data),
}
