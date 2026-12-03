import type { DashboardRoomCategoryItem } from '@hotelmind/contracts'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@hotelmind/ui'
import { Home as HomeIcon } from 'lucide-react'

interface RoomCategoryDistributionCardProps {
  items: DashboardRoomCategoryItem[]
}

export function RoomCategoryDistributionCard({
  items,
}: RoomCategoryDistributionCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HomeIcon className="h-5 w-5" aria-hidden="true" />
          Distribuição por Tipo de Quarto
        </CardTitle>
        <CardDescription>
          Ocupação atual por categoria de acomodação
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {items.map(item => (
            <div
              key={item.category_id}
              className="flex flex-col items-center rounded-lg border border-surface-inset-border bg-surface-inset p-4"
            >
              <span className="mb-2 text-sm font-medium">{item.name}</span>
              <span className="text-2xl font-bold">{item.quantity}</span>
              <span className="mt-1 text-xs text-muted-foreground">
                quartos
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
