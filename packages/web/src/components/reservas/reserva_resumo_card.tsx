import { ReservaCabecalho } from '@/components/reservas/reserva_cabecalho'
import { ReservaStatusBadge } from '@/components/reservas/reserva_status_badge'
import { formatar_brl } from '@/lib/reserva_format'
import type { Reservation } from '@/types/calendario_reserva'

interface ReservaResumoCardProps {
  reservation: Reservation
}

function Linha({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  )
}

export function ReservaResumoCard({ reservation }: ReservaResumoCardProps) {
  return (
    <div className="space-y-3 text-xs">
      <ReservaCabecalho reservation={reservation} compacto />

      <div className="flex items-center justify-between gap-2 border-t pt-2">
        <span className="font-mono text-sm font-semibold">
          {reservation.codigo}
        </span>
        <ReservaStatusBadge status={reservation.status} />
      </div>

      <dl className="space-y-1">
        <Linha label="Titular">{reservation.titular.nome}</Linha>
        {reservation.regime_titulo && (
          <Linha label="Regime">{reservation.regime_titulo}</Linha>
        )}
        <Linha label="Valor total">
          {formatar_brl(reservation.valor_total)}
        </Linha>
        {reservation.parceiro_nome && (
          <Linha label="Parceiro">{reservation.parceiro_nome}</Linha>
        )}
        <Linha label="Observações">
          <p className="line-clamp-6 whitespace-pre-wrap">
            {reservation.observacoes || 'Sem observações'}
          </p>
        </Linha>
      </dl>
    </div>
  )
}
