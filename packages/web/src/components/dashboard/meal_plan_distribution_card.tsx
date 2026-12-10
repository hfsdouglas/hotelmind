import type { DashboardMealPlanItem } from '@hotelmind/contracts'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@hotelmind/ui'
import { UtensilsCrossed } from 'lucide-react'

interface MealPlanDistributionCardProps {
  items: DashboardMealPlanItem[]
  /** Total guests on the date: the base of each bar. */
  total: number
}

function share(quantity: number, total: number): number {
  if (total <= 0) return 0
  return Math.min((quantity / total) * 100, 100)
}

export function MealPlanDistributionCard({
  items,
  total,
}: MealPlanDistributionCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
          Pessoas por Regime de Alimentação
        </CardTitle>
        <CardDescription>
          Distribuição dos hóspedes por tipo de plano alimentar
        </CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nenhum hóspede neste dia.
          </p>
        )}
        <ul className="space-y-4">
          {items.map(item => (
            <li
              key={item.meal_plan_id}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div
                  className="h-3 w-3 rounded-full border border-foreground/10"
                  style={{ backgroundColor: item.cor_pulseira }}
                />
                <span className="text-sm font-medium">{item.title}</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-2 w-32 rounded-full bg-muted">
                  <div
                    className="h-2 rounded-full"
                    style={{
                      width: `${share(item.quantity, total)}%`,
                      backgroundColor: item.cor_pulseira,
                    }}
                  />
                </div>
                <span className="w-12 text-right text-sm font-bold">
                  {item.quantity}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
