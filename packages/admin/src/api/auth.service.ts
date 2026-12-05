import { api } from '@/lib/axios'
import type { AdminSession, LoginResponse } from '@/types/auth'

export interface LoginData {
  email: string
  password: string
}

export const authService = {
  login: (data: LoginData) =>
    api.post<LoginResponse>('/auth/login', data).then(res => res.data),
  me: () => api.get<AdminSession>('/auth/me').then(res => res.data),
  logout: () =>
    api.post<{ message: string }>('/auth/logout').then(res => res.data),
}
