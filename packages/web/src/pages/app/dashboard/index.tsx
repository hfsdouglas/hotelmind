import { useState } from 'react'
import { DashboardDateFilter } from '@/components/dashboard/dashboard_date_filter'
import { DashboardMetrics } from '@/components/dashboard/dashboard_metrics'
import { DashboardOverviewSkeleton } from '@/components/dashboard/dashboard_overview_skeleton'
import { MealPlanDistributionCard } from '@/components/dashboard/meal_plan_distribution_card'
import { RoomCategoryDistributionCard } from '@/components/dashboard/room_category_distribution_card'
import { PageHeader } from '@/components/layout/page_header'
import { useDashboardOverview } from '@/hooks/use_dashboard_overview'
import { usePageTitle } from '@/hooks/use_document_title'

function today_iso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function VisaoGeral() {
  usePageTitle('Visão Geral')

  const [date, setDate] = useState(today_iso)
  const { data: overview, isPending, isError } = useDashboardOverview(date)

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Visão Geral"
        description="Dashboard com informações gerais do hotel"
      >
        <DashboardDateFilter value={date} onChange={setDate} />
      </PageHeader>

      <div className="flex-1 space-y-6 overflow-y-auto">
        {overview ? (
          <>
            <DashboardMetrics overview={overview} />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <MealPlanDistributionCard
                items={overview.hospedes_by_meal_plan}
                total={overview.total_hospedes}
              />
              <RoomCategoryDistributionCard
                items={overview.rooms_by_category}
              />
            </div>
          </>
        ) : isError ? (
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar o dashboard.
          </p>
        ) : isPending ? (
          <DashboardOverviewSkeleton />
        ) : null}
      </div>
    </div>
  )
}

export { VisaoGeral as DashboardPage }
