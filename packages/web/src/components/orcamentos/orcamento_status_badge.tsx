import type {
  OrcamentoReservaResumo,
  OrcamentoStatus,
} from '@hotelmind/contracts'
import { Badge } from '@hotelmind/ui'

type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline'

const STATUS_CONFIG: Record<
  OrcamentoStatus,
  { label: string; variant: BadgeVariant }
> = {
  pendente: { label: 'Pendente', variant: 'secondary' },
  aprovado: { label: 'Aprovado', variant: 'default' },
  cancelado: { label: 'Cancelado', variant: 'destructive' },
  expirado: { label: 'Expirado', variant: 'outline' },
  convertido: { label: 'Convertido', variant: 'default' },
}

interface OrcamentoStatusBadgeProps {
  status: OrcamentoStatus
  reserva?: OrcamentoReservaResumo | null
}

export function OrcamentoStatusBadge({
  status,
  reserva,
}: OrcamentoStatusBadgeProps) {
  const { label, variant } = STATUS_CONFIG[status]

  return (
    <div className="flex flex-col items-start gap-0.5">
      <Badge variant={variant} className="text-xs">
        {label}
      </Badge>
      {status === 'convertido' && reserva && (
        <span className="text-[10px] text-muted-foreground">
          Reserva {reserva.codigo}
        </span>
      )}
    </div>
  )
}
