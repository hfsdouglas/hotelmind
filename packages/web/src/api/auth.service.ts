import type {
  DiscountAuthorizationPayload,
  DiscountAuthorizationResponse,
} from '@hotelmind/contracts'
import { routesService } from '@/api/routes.service'
import { api } from '@/lib/axios'
import type { LoginFormData } from '@/schemas/auth.schema'
import type { LoginResponse, RotaMenu, SuporteSession } from '@/types/auth'

export interface MeResponse {
  user: {
    id: string
    nome_completo: string
    email: string
    hotel_id: string
    grupos_ids?: string | null
    funcao?: string | null
    master: boolean
    unlimited_discount: boolean
    discount_limit: number
  }
  hotel: {
    id: string
    nome_hotel: string
    nome_fantasia: string
    cnpj: string
  }
  rota_ids: string[]
  suporte?: SuporteSession
}

/** Menu entries: the hotel routes (admin_api) allowed by the user's groups. */
async function resolve_menu(rota_ids: string[]): Promise<RotaMenu[]> {
  const allowed = new Set(rota_ids)
  const hotel_routes = await routesService.listHotelRoutes()
  return hotel_routes
    .filter(route => allowed.has(route.id))
    .map(({ modulo, recurso, rota, icone, ordem }) => ({
      modulo,
      recurso,
      rota,
      icone,
      ordem,
    }))
}

export const authService = {
  /** Signs in even if admin_api is down; the menu is synced later. */
  login: async (data: LoginFormData) => {
    const { data: session } = await api.post<LoginResponse>('/auth/login', data)
    const rotas = await resolve_menu(session.rota_ids).catch(() => [])
    return { ...session, rotas }
  },
  me: async () => {
    const { data: session } = await api.get<MeResponse>('/auth/me')
    return { ...session, rotas: await resolve_menu(session.rota_ids) }
  },
  authorizeDiscount: (data: DiscountAuthorizationPayload) =>
    api
      .post<DiscountAuthorizationResponse>(
        '/auth/discount-authorizations',
        data
      )
      .then(res => res.data),
  logout: () =>
    api.post<{ message: string }>('/auth/logout').then(res => res.data),
}
