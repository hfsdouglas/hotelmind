import { Badge } from '@hotelmind/ui'
import type { SituacaoCheckIn } from '@/lib/check_in_dia'

const VELADO =
  "relative overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:bg-background/45 before:content-['']"

const SITUACAO_CLASSES: Record<SituacaoCheckIn, string> = {
  pendente: `bg-primary border-primary text-primary-foreground ${VELADO}`,
  realizado: `bg-reservation-checkin border-reservation-checkin text-white ${VELADO}`,
}

const SITUACAO_LABEL: Record<SituacaoCheckIn, string> = {
  pendente: 'Pendente de check-in',
  realizado: 'Em check-in',
}

interface SituacaoCheckInBadgeProps {
  situacao: SituacaoCheckIn
}

export function SituacaoCheckInBadge({ situacao }: SituacaoCheckInBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={`shadow-none ${SITUACAO_CLASSES[situacao]}`}
    >
      <span className="relative z-10 font-medium tracking-wide">
        {SITUACAO_LABEL[situacao]}
      </span>
    </Badge>
  )
}
