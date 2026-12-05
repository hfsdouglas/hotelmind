import { api } from '@/lib/axios'

export interface User {
  id: string
  nome_completo: string
  email: string
  nascimento: string
  genero: string
  celular: string
  cpf: string
}

export type UserFormData = Omit<User, 'id'> & { senha: string }

export interface PaginatedUsers {
  data: User[]
  meta: { pagina: number; limite: number; total: number; ultima_pagina: number }
}

export const usersService = {
  list: (params: Record<string, unknown>) =>
    api.get<PaginatedUsers>('/admin/usuarios', { params }).then(r => r.data),
  findById: (id: string) =>
    api.get<User>(`/admin/usuarios/${id}`).then(r => r.data),
  create: (data: UserFormData) =>
    api.post<User>('/admin/usuarios', data).then(r => r.data),
  update: (id: string, data: Partial<UserFormData>) =>
    api.put<User>(`/admin/usuarios/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/admin/usuarios/${id}`),
}
