import { Skeleton } from '@hotelmind/ui'

export function DashboardOverviewSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando dashboard"
      className="space-y-6"
    >
      {[0, 1].map(row => (
        <div
          key={row}
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4"
        >
          {[0, 1, 2, 3].map(col => (
            <Skeleton key={col} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ))}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    </div>
  )
}
