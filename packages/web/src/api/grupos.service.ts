import type {
  GroupRoutes,
  Grupo,
  GrupoMaster,
  PaginatedResponse,
} from '@hotelmind/contracts'
import { api } from '@/lib/axios'

export interface GrupoListParams {
  pagina?: number
  limite?: number
  busca?: string
  ordenar_por?: string
  direcao?: 'asc' | 'desc'
  status?: string
}

export interface CreateGrupoPayload {
  grupo: string
  descricao?: string | null
  status?: 'S' | 'N'
  master?: GrupoMaster
  limite_desconto?: number
  permite_desconto_ilimitado?: boolean
}

export interface UpdateGrupoPayload {
  grupo?: string
  descricao?: string | null
  status?: 'S' | 'N'
  master?: GrupoMaster
  limite_desconto?: number
  permite_desconto_ilimitado?: boolean
}

export const gruposService = {
  list: (params: GrupoListParams) =>
    api.get<PaginatedResponse<Grupo>>('/grupos', { params }).then(r => r.data),

  get: (id: string) => api.get<Grupo>(`/grupos/${id}`).then(r => r.data),

  create: (data: CreateGrupoPayload) =>
    api.post<Grupo>('/grupos', data).then(r => r.data),

  update: (id: string, data: UpdateGrupoPayload) =>
    api.put<Grupo>(`/grupos/${id}`, data).then(r => r.data),

  delete: (id: string) => api.delete(`/grupos/${id}`),

  listRotas: (id: string) =>
    api.get<GroupRoutes>(`/grupos/${id}/rotas`).then(r => r.data.rota_ids),

  syncRotas: (id: string, rota_ids: string[]) =>
    api
      .put<GroupRoutes>(`/grupos/${id}/rotas`, { rota_ids })
      .then(r => r.data.rota_ids),
}
