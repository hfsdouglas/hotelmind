import type { RotaMenu } from './rotas.js'

export interface AuthUser {
  id: string
  nome_completo: string
  email: string
  hotel_id: string
  grupos_ids?: string | null
  /** Display role (names of the user's groups); absent when unknown. */
  funcao?: string | null
  master: boolean
  desconto_ilimitado: boolean
  limite_desconto: number
}

export interface AuthHotel {
  id: string
  nome_hotel: string
  nome_fantasia: string
  cnpj: string
}

export interface SuporteSession {
  administrador_nome: string
}

export interface LoginResponse {
  user: AuthUser
  hotel: AuthHotel
  message: string
  /** Routes allowed by the user's groups; resolve them against admin_api. */
  rota_ids: string[]
  suporte?: SuporteSession
}

export type { RotaMenu }
