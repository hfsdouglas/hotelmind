import type { Guest, GuestInput, TipoDocumento } from '@hotelmind/contracts'
import type {
  PaginatedResult,
  PaginationInput,
} from '@/core/repositories/pagination'

export type GuestSortField = 'nome_completo' | 'numero_documento' | 'created_at'

export interface GuestPaginationInput extends PaginationInput {
  ordenar_por?: GuestSortField
}

/** A guest without its address (the address lives in IGuestAddressRepository). */
export type GuestRecord = Omit<Guest, 'endereco'>

/** Guest scalar data; any `endereco` key is ignored. */
export type GuestRecordInput = Omit<GuestInput, 'endereco'>

export interface IGuestRepository {
  list(
    hotel_id: string,
    pagination: GuestPaginationInput
  ): Promise<PaginatedResult<GuestRecord>>
  find_by_id(hotel_id: string, id: string): Promise<GuestRecord | null>
  find_by_document(
    hotel_id: string,
    tipo_documento: TipoDocumento,
    numero_documento: string
  ): Promise<GuestRecord | null>
  create(hotel_id: string, data: GuestRecordInput): Promise<GuestRecord>
  /** Full replace of the scalar fields. Null when not found in the hotel. */
  update(
    hotel_id: string,
    id: string,
    data: GuestRecordInput
  ): Promise<GuestRecord | null>
  delete(hotel_id: string, id: string): Promise<void>
  count_reservation_links(hotel_id: string, id: string): Promise<number>
}
