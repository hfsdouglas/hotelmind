import { Badge, cn } from '@hotelmind/ui'
import type { PdvHospedeSituacao } from '@/types/pdv'
import { PDV_PILL } from '@/util/pdv_estilos'
import { HOSPEDE_SITUACAO_LABEL } from '@/util/pdv_labels'

export function PdvHospedeSituacaoBadge({
  situacao,
  className,
}: {
  situacao: PdvHospedeSituacao
  className?: string
}) {
  return (
    <Badge
      variant={situacao === 'hospedado' ? 'success' : 'warning'}
      className={cn(PDV_PILL, 'shrink-0', className)}
    >
      {HOSPEDE_SITUACAO_LABEL[situacao]}
    </Badge>
  )
}
