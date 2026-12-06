import type { Address } from '@/core/entities/address'
import type { Hotel } from '@/core/entities/hotel'
import type {
  PaginatedResult,
  PaginationInput,
} from '@/core/repositories/pagination'

export interface HotelPaginationInput extends PaginationInput {
  status?: string
}

export interface CreateHotelData {
  nome_hotel: string
  razao_social: string
  nome_fantasia: string
  cnpj: string
  email_comercial: string
  telefone_comercial: string
  website?: string | null
  status?: string
  endereco?: Address | null
}

export interface UpdateHotelData {
  nome_hotel?: string
  razao_social?: string
  nome_fantasia?: string
  cnpj?: string
  email_comercial?: string
  telefone_comercial?: string
  website?: string | null
  status?: string
  /** `undefined` keeps the saved address, `null` removes it. */
  endereco?: Address | null
}

export interface IHotelRepository {
  list(params: HotelPaginationInput): Promise<PaginatedResult<Hotel>>
  findById(id: string): Promise<Hotel | null>
  create(data: CreateHotelData): Promise<Hotel>
  update(id: string, data: UpdateHotelData): Promise<Hotel>
  delete(id: string): Promise<void>
}
