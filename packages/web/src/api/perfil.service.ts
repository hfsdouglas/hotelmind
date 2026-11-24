import type { Perfil, UpdatePerfilPayload } from '@hotelmind/contracts'
import { api } from '@/lib/axios'

export const perfilService = {
  async get(): Promise<Perfil> {
    const { data } = await api.get<Perfil>('/perfil')
    return data
  },

  async update(payload: UpdatePerfilPayload): Promise<Perfil> {
    const { data } = await api.put<Perfil>('/perfil', payload)
    return data
  },
}
