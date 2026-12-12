import { Badge, cn, StatusDot } from '@hotelmind/ui'
import type { PdvNfceStatus } from '@/types/pdv'
import { PDV_PILL } from '@/util/pdv_estilos'
import { NFCE_STATUS_LABEL } from '@/util/pdv_labels'

type Tom = 'success' | 'warning' | 'destructive' | 'muted'

export const NFCE_STATUS_TOM: Record<PdvNfceStatus, Tom> = {
  indisponivel: 'destructive',
  pendente: 'warning',
  autorizada: 'success',
  rejeitada: 'destructive',
  cancelada: 'muted',
}

interface PdvNfceChipProps {
  status: PdvNfceStatus
  /** Opens the NFC-e history modal. */
  onClick: () => void
}

/** `NFC-e` footer chip: colored status dot; click opens the history. */
export function PdvNfceChip({ status, onClick }: PdvNfceChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={NFCE_STATUS_LABEL[status]}
      aria-label={`${NFCE_STATUS_LABEL[status]}. Abrir histórico da NFC-e`}
      className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground"
    >
      <Badge
        variant="outline"
        className={cn(
          PDV_PILL,
          'gap-1.5 border-primary-foreground/30 bg-primary-foreground/15 text-primary-foreground hover:bg-primary-foreground/25'
        )}
      >
        <StatusDot tone={NFCE_STATUS_TOM[status]} />
        NFC-e
      </Badge>
    </button>
  )
}
