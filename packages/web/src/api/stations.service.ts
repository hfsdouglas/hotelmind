import type {
  Station,
  StationInput,
  StationListParams,
  StationListResponse,
  StationUpdateInput,
} from '@hotelmind/contracts'
import { api } from '@/lib/axios'

export const stationsService = {
  list: (params: StationListParams) =>
    api.get<StationListResponse>('/stations', { params }).then(r => r.data),

  get: (id: string) => api.get<Station>(`/stations/${id}`).then(r => r.data),

  create: (data: StationInput) =>
    api.post<Station>('/stations', data).then(r => r.data),

  update: (id: string, data: StationUpdateInput) =>
    api.put<Station>(`/stations/${id}`, data).then(r => r.data),

  activate: (id: string) =>
    api.patch<Station>(`/stations/${id}/activate`).then(r => r.data),

  deactivate: (id: string) =>
    api.patch<Station>(`/stations/${id}/deactivate`).then(r => r.data),

  remove: (id: string) => api.delete(`/stations/${id}`).then(() => undefined),
}
