import type { ReservaStatus } from '@hotelmind/contracts'
import type {
  ActiveRoomRow,
  IDashboardRepository,
  OccupyingReservationRow,
  RealizedKind,
} from '../dashboard.repository'

export interface InMemoryDashboardReservation extends OccupyingReservationRow {
  hotel_id: string
  status: ReservaStatus
  check_in: string
  check_out: string
  check_in_realizado_em: Date | null
  check_out_realizado_em: Date | null
}

export interface InMemoryDashboardRoom extends ActiveRoomRow {
  hotel_id: string
  status: 'S' | 'N'
}

const OCCUPYING_STATUSES: ReservaStatus[] = [
  'a_confirmar',
  'confirmada',
  'check_in',
  'check_out',
]

export class InMemoryDashboardRepository implements IDashboardRepository {
  public reservations: InMemoryDashboardReservation[] = []
  public rooms: InMemoryDashboardRoom[] = []

  async count_realized(
    hotel_id: string,
    kind: RealizedKind,
    start: Date,
    end: Date
  ): Promise<number> {
    return this.reservations.filter(r => {
      if (r.hotel_id !== hotel_id) return false
      const at =
        kind === 'check_in' ? r.check_in_realizado_em : r.check_out_realizado_em
      return at !== null && at >= start && at < end
    }).length
  }

  async find_occupying_reservations(
    hotel_id: string,
    date: string
  ): Promise<OccupyingReservationRow[]> {
    return this.reservations
      .filter(
        r =>
          r.hotel_id === hotel_id &&
          OCCUPYING_STATUSES.includes(r.status) &&
          r.check_in <= date &&
          date < r.check_out
      )
      .map(r => ({
        reserva_id: r.reserva_id,
        quarto_id: r.quarto_id,
        regime_id: r.regime_id,
        regime_titulo: r.regime_titulo,
        quantidade_adultos: r.quantidade_adultos,
        quantidade_criancas: r.quantidade_criancas,
      }))
  }

  async count_confirmed_arrivals(
    hotel_id: string,
    date: string
  ): Promise<number> {
    return this.reservations.filter(
      r =>
        r.hotel_id === hotel_id &&
        r.status === 'confirmada' &&
        r.check_in === date
    ).length
  }

  async find_active_rooms(hotel_id: string): Promise<ActiveRoomRow[]> {
    return this.rooms
      .filter(r => r.hotel_id === hotel_id && r.status === 'S')
      .map(r => ({
        quarto_id: r.quarto_id,
        categoria_id: r.categoria_id,
        categoria_nome: r.categoria_nome,
        categoria_ativa: r.categoria_ativa,
      }))
  }
}
