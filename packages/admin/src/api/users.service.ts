import { api } from '@/lib/axios'

export interface User {
  id: string
  nome_completo: string
  email: string
  nascimento: string
  genero: string
  celular: string
  cpf: string
  /** Absent in list results. */
  endereco?:
    | (Omit<UserAddress, 'complemento' | 'cmun'> & {
        complemento: string | null
        cmun: string | null
      })
    | null
}

export interface UserAddress {
  cep: string
  logradouro: string
  numero: string
  complemento: string
  bairro: string
  cidade: string
  estado: string
  pais: string
  estrangeiro: boolean
  cmun: string
}

/** `endereco: null` removes the saved address. */
export type UserFormData = Omit<User, 'id' | 'endereco'> & {
  endereco: UserAddress | null
}

export interface PaginatedUsers {
  data: User[]
  meta: { pagina: number; limite: number; total: number; ultima_pagina: number }
}

export const usersService = {
  list: (params: Record<string, unknown>) =>
    api.get<PaginatedUsers>('/usuarios', { params }).then(r => r.data),
  findById: (id: string) => api.get<User>(`/usuarios/${id}`).then(r => r.data),
  create: (data: UserFormData) =>
    api.post<User>('/usuarios', data).then(r => r.data),
  update: (id: string, data: Partial<UserFormData>) =>
    api.put<User>(`/usuarios/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/usuarios/${id}`),
}
