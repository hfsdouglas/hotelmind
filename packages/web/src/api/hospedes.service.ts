import type {
  Hospede,
  HospedeInput,
  HospedeLookupParams,
  HospedeLookupResult,
  PaginatedResponse,
} from '@hotelmind/contracts'
import { api } from '@/lib/axios'

export interface HospedeListParams {
  pagina?: number
  limite?: number
  busca?: string
  ordenar_por?: string
  direcao?: 'asc' | 'desc'
}

export const hospedesService = {
  list: (params: HospedeListParams) =>
    api
      .get<PaginatedResponse<Hospede>>('/hospedes', { params })
      .then(r => r.data),

  lookup: (params: HospedeLookupParams) =>
    api
      .get<HospedeLookupResult>('/hospedes/lookup', { params })
      .then(r => r.data),

  get: (id: string) => api.get<Hospede>(`/hospedes/${id}`).then(r => r.data),

  create: (data: HospedeInput) =>
    api.post<Hospede>('/hospedes', data).then(r => r.data),

  update: (id: string, data: HospedeInput) =>
    api.put<Hospede>(`/hospedes/${id}`, data).then(r => r.data),

  remove: (id: string) => api.delete(`/hospedes/${id}`).then(() => undefined),
}
