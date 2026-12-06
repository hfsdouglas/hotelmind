import type { Address, SavedAddress } from '@/api/address'
import { api } from '@/lib/axios'

export interface Hotel {
  id: string
  nome_hotel: string
  razao_social: string
  nome_fantasia: string
  cnpj: string
  email_comercial: string
  telefone_comercial: string
  website: string | null
  status: 'S' | 'N'
  /** Absent in list results. */
  endereco?: SavedAddress | null
}

export interface HotelFormData {
  nome_hotel: string
  razao_social: string
  nome_fantasia: string
  cnpj: string
  email_comercial: string
  telefone_comercial: string
  website?: string | null
  status?: 'S' | 'N'
  /** `null` removes the saved address. */
  endereco?: Address | null
}

export interface PaginatedHoteis {
  data: Hotel[]
  meta: { pagina: number; limite: number; total: number; ultima_pagina: number }
}

export interface Rota {
  id: string
  modulo: string
  recurso: string
  rota: string
  icone: string | null
  ordem: number
  ativo: boolean
}

export const hoteisService = {
  list: (params: Record<string, unknown>) =>
    api.get<PaginatedHoteis>('/hoteis', { params }).then(r => r.data),
  findById: (id: string) => api.get<Hotel>(`/hoteis/${id}`).then(r => r.data),
  create: (data: HotelFormData) =>
    api.post<Hotel>('/hoteis', data).then(r => r.data),
  update: (id: string, data: Partial<HotelFormData>) =>
    api.put<Hotel>(`/hoteis/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/hoteis/${id}`),
  getRotas: (id: string) =>
    api.get<Rota[]>(`/hoteis/${id}/rotas`).then(r => r.data),
  setRotas: (id: string, rota_ids: string[]) =>
    api.put(`/hoteis/${id}/rotas`, { rota_ids }),
}
