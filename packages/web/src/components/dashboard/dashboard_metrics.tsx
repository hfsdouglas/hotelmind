import type { DashboardOverview } from '@hotelmind/contracts'
import {
  Baby,
  Bed,
  BedDouble,
  CalendarCheck,
  CalendarX,
  CheckCircle,
  TrendingUp,
  Users,
} from 'lucide-react'
import { DashboardMetricCard } from './dashboard_metric_card'

interface DashboardMetricsProps {
  overview: DashboardOverview
}

export function DashboardMetrics({ overview }: DashboardMetricsProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashboardMetricCard
          title="Total de Pessoas"
          value={overview.total_hospedes}
          description="Hóspedes no hotel hoje"
          icon={Users}
        />
        <DashboardMetricCard
          title="Total de Crianças"
          value={overview.total_children}
          description="Menores de 12 anos"
          icon={Baby}
        />
        <DashboardMetricCard
          title="Taxa de Ocupação"
          value={`${overview.occupancy_rate}%`}
          description="Quartos ocupados"
          icon={TrendingUp}
        />
        <DashboardMetricCard
          title="Reservas Confirmadas"
          value={overview.confirmed_reservations}
          description="Para hoje"
          icon={CheckCircle}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashboardMetricCard
          title="Check-ins Hoje"
          value={overview.check_ins}
          description="Entradas realizadas hoje"
          icon={CalendarCheck}
        />
        <DashboardMetricCard
          title="Check-outs Hoje"
          value={overview.check_outs}
          description="Saídas realizadas hoje"
          icon={CalendarX}
        />
        <DashboardMetricCard
          title="Quartos Ocupados"
          value={overview.occupied_rooms}
          description="Em uso no momento"
          icon={Bed}
        />
        <DashboardMetricCard
          title="Quartos Disponíveis"
          value={overview.available_rooms}
          description="Prontos para reserva"
          icon={BedDouble}
        />
      </div>
    </div>
  )
}
