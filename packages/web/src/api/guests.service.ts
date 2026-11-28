import type {
  Guest,
  GuestInput,
  GuestLookupParams,
  GuestLookupResult,
  PaginatedResponse,
} from '@hotelmind/contracts'
import { api } from '@/lib/axios'

export interface GuestListParams {
  pagina?: number
  limite?: number
  busca?: string
  ordenar_por?: string
  direcao?: 'asc' | 'desc'
}

export const guestsService = {
  list: (params: GuestListParams) =>
    api.get<PaginatedResponse<Guest>>('/guests', { params }).then(r => r.data),

  lookup: (params: GuestLookupParams) =>
    api.get<GuestLookupResult>('/guests/lookup', { params }).then(r => r.data),

  get: (id: string) => api.get<Guest>(`/guests/${id}`).then(r => r.data),

  create: (data: GuestInput) =>
    api.post<Guest>('/guests', data).then(r => r.data),

  update: (id: string, data: GuestInput) =>
    api.put<Guest>(`/guests/${id}`, data).then(r => r.data),

  remove: (id: string) => api.delete(`/guests/${id}`).then(() => undefined),
}
