import { formatar_camas_resumo } from '@/lib/camas'
import {
  formatar_data,
  formatar_diarias,
  formatar_ocupacao,
} from '@/lib/reserva_format'
import type { Reservation } from '@/types/calendario_reserva'

interface ReservaCabecalhoProps {
  reservation: Pick<
    Reservation,
    | 'categoria_nome'
    | 'quarto_identificacao'
    | 'camas'
    | 'adultos'
    | 'criancas'
    | 'pets'
    | 'checkIn'
    | 'checkOut'
    | 'diarias'
  >
  compacto?: boolean
}

/** Mesmo padrão em todo lugar: suíte, camas | ocupação e período. */
export function ReservaCabecalho({
  reservation,
  compacto = false,
}: ReservaCabecalhoProps) {
  return (
    <div className={compacto ? 'space-y-0.5' : 'space-y-1'}>
      <p
        className={`text-foreground font-semibold ${compacto ? 'text-sm' : 'text-base'}`}
      >
        Suíte {reservation.categoria_nome} - {reservation.quarto_identificacao}
      </p>
      <p className="text-muted-foreground">
        {formatar_camas_resumo(reservation.camas)} |{' '}
        {formatar_ocupacao(reservation)}
      </p>
      <p className="text-muted-foreground">
        {formatar_data(reservation.checkIn)} -{' '}
        {formatar_data(reservation.checkOut)} (
        {formatar_diarias(reservation.diarias)})
      </p>
    </div>
  )
}
