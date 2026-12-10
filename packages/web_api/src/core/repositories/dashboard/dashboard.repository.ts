export type RealizedKind = 'check_in' | 'check_out'

/** Reservation that occupies a room on a date (blocking status + date range). */
export interface OccupyingReservationRow {
  reserva_id: string
  quarto_id: string
  regime_id: string
  regime_titulo: string
  regime_cor_pulseira: string
  quantidade_adultos: number
  quantidade_criancas: number
}

/** Room with `status = 'S'` and its category. */
export interface ActiveRoomRow {
  quarto_id: string
  categoria_id: string
  categoria_nome: string
  categoria_ativa: boolean
}

/** Read-only queries for the dashboard; every method is scoped by `hotel_id`. */
export interface IDashboardRepository {
  /** Reservations whose `<kind>_realizado_em` is in `[start, end)`. */
  count_realized(
    hotel_id: string,
    kind: RealizedKind,
    start: Date,
    end: Date
  ): Promise<number>
  /** Blocking statuses with `check_in <= date < check_out`. */
  find_occupying_reservations(
    hotel_id: string,
    date: string
  ): Promise<OccupyingReservationRow[]>
  /** `status = 'confirmada'` with `check_in = date`. */
  count_confirmed_arrivals(hotel_id: string, date: string): Promise<number>
  find_active_rooms(hotel_id: string): Promise<ActiveRoomRow[]>
}
