import type { Station, StationSummary } from '@hotelmind/contracts'
import type { StationData } from '@/core/entities/station'
import type {
  PaginatedResult,
  PaginationInput,
} from '@/core/repositories/pagination'

export type StationSortField = 'descricao' | 'created_at'

export interface StationPaginationInput extends PaginationInput {
  ordenar_por?: StationSortField
  ativa?: boolean
}

export interface IStationRepository {
  list(
    hotel_id: string,
    pagination: StationPaginationInput
  ): Promise<PaginatedResult<StationSummary>>
  find_by_id(hotel_id: string, id: string): Promise<Station | null>
  /** Case-insensitive exact match on the description, scoped to the hotel. */
  find_by_descricao(
    hotel_id: string,
    descricao: string
  ): Promise<StationSummary | null>
  /** Creates the station (active) with its tables; table ids are ignored. */
  create(hotel_id: string, data: StationData): Promise<Station>
  /**
   * Replaces data and table set atomically: tables with `id` are updated,
   * without `id` created, absent ones removed. Null when not in the hotel.
   */
  update_with_tables(
    hotel_id: string,
    id: string,
    data: StationData
  ): Promise<Station | null>
  set_active(
    hotel_id: string,
    id: string,
    ativa: boolean
  ): Promise<Station | null>
  count_tables(hotel_id: string, id: string): Promise<number>
  delete(hotel_id: string, id: string): Promise<void>
}
