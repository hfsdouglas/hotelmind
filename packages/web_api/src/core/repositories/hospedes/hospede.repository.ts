import type { Hospede, HospedeInput, TipoDocumento } from '@hotelmind/contracts'
import type {
  PaginatedResult,
  PaginationInput,
} from '@/core/repositories/pagination'

export type HospedeSortField =
  | 'nome_completo'
  | 'numero_documento'
  | 'created_at'

export interface HospedePaginationInput extends PaginationInput {
  ordenar_por?: HospedeSortField
}

/** A guest without its address (the address lives in IHospedeEnderecoRepository). */
export type HospedeRecord = Omit<Hospede, 'endereco'>

/** Normalized contact for an exact lookup (exactly one key is expected). */
export interface ContatoHospedeQuery {
  telefone?: string
  email?: string
}

/** Guest scalar data; any `endereco` key is ignored. */
export type HospedeRecordInput = Omit<HospedeInput, 'endereco'>

export interface IHospedeRepository {
  list(
    hotel_id: string,
    pagination: HospedePaginationInput
  ): Promise<PaginatedResult<HospedeRecord>>
  find_by_id(hotel_id: string, id: string): Promise<HospedeRecord | null>
  find_by_document(
    hotel_id: string,
    tipo_documento: TipoDocumento,
    numero_documento: string
  ): Promise<HospedeRecord | null>
  create(hotel_id: string, data: HospedeRecordInput): Promise<HospedeRecord>
  /** Full replace of the scalar fields. Null when not found in the hotel. */
  update(
    hotel_id: string,
    id: string,
    data: HospedeRecordInput
  ): Promise<HospedeRecord | null>
  delete(hotel_id: string, id: string): Promise<void>
  count_reservation_links(hotel_id: string, id: string): Promise<number>
  /**
   * Exact match on the normalized phone or the e-mail (case-insensitive),
   * scoped to the hotel, ordered by `updated_at desc`, capped at `limit`.
   */
  find_by_contact(
    hotel_id: string,
    contact: ContatoHospedeQuery,
    limit?: number
  ): Promise<HospedeRecord[]>
  count_quote_links(hotel_id: string, id: string): Promise<number>
}
