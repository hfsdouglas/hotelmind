import type { ReservaStatus } from '@hotelmind/contracts'
import { Badge } from '@hotelmind/ui'
import { STATUS_RESERVA_LABEL } from '@/types/calendario_reserva'

// Camada suave sobre todo o badge: esmaece a cor forte do tema do calendário.
const VELADO =
  "relative overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:bg-background/45 before:content-['']"

// Mesmo tema das células do calendário (reservation_cell.tsx):
// a confirmar listrada, confirmada sólida primária, check-in verde.
const STATUS_CLASSES: Record<ReservaStatus, string> = {
  a_confirmar: `bg-reservation-to-confirm border-primary text-foreground ${VELADO}`,
  confirmada: `bg-primary border-primary text-primary-foreground ${VELADO}`,
  check_in: `bg-reservation-checkin border-reservation-checkin text-white ${VELADO}`,
  check_out: 'bg-muted text-muted-foreground border-border',
  no_show:
    'bg-purple-500/10 text-purple-700 border-purple-300 dark:bg-purple-500/15 dark:text-purple-400 dark:border-purple-800',
  cancelada: 'bg-destructive/10 text-destructive border-destructive/30',
}

interface ReservaStatusBadgeProps {
  status: ReservaStatus
}

export function ReservaStatusBadge({ status }: ReservaStatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={`shadow-none ${STATUS_CLASSES[status]}`}
    >
      <span className="relative z-10 font-extrabold tracking-wide">
        {STATUS_RESERVA_LABEL[status]}
      </span>
    </Badge>
  )
}
