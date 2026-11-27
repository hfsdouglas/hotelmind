import type { Guest, GuestInput, TipoDocumento } from '@hotelmind/contracts'
import type {
  PaginatedResult,
  PaginationInput,
} from '@/core/repositories/pagination'

export type GuestSortField = 'nome_completo' | 'numero_documento' | 'created_at'

export interface GuestPaginationInput extends PaginationInput {
  ordenar_por?: GuestSortField
}

export interface IGuestRepository {
  list(
    hotel_id: string,
    pagination: GuestPaginationInput
  ): Promise<PaginatedResult<Guest>>
  find_by_id(hotel_id: string, id: string): Promise<Guest | null>
  find_by_document(
    hotel_id: string,
    tipo_documento: TipoDocumento,
    numero_documento: string
  ): Promise<Guest | null>
  create(hotel_id: string, data: GuestInput): Promise<Guest>
  /** Full replace; `endereco` null/omitted removes the address. Null when not found in the hotel. */
  update(hotel_id: string, id: string, data: GuestInput): Promise<Guest | null>
  delete(hotel_id: string, id: string): Promise<void>
  count_reservation_links(hotel_id: string, id: string): Promise<number>
}
