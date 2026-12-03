import { Card, CardContent, CardHeader, CardTitle } from '@hotelmind/ui'
import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'

interface DashboardMetricCardProps {
  title: string
  value: string | number
  description: string
  icon: LucideIcon
}

export function DashboardMetricCard({
  title,
  value,
  description,
  icon: Icon,
}: DashboardMetricCardProps) {
  const title_id = useId()

  return (
    <Card role="group" aria-labelledby={title_id}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle id={title_id} className="text-sm font-medium">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  )
}
