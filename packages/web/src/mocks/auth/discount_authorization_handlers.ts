import { HttpResponse, http } from 'msw'
import {
  MASTER_CARLOS_ID,
  MASTER_MARIA_ID,
} from '../usuarios/usuarios_handlers'
import { menu_rotas_fixture } from './auth_rotas_fixture'

const BASE_URL = 'http://localhost:3000'

export const VALID_MASTER_PASSWORD = 'senha-master-123'
export const DISCOUNT_AUTHORIZATION_TOKEN = 'token-autorizacao-desconto'

interface PolicyMock {
  master: boolean
  unlimited_discount: boolean
  discount_limit: number
}

/** Staff accounts with a discount policy, all with password `password123`. */
export const users_with_policy: Record<string, PolicyMock> = {
  'limitado@example.com': {
    master: false,
    unlimited_discount: false,
    discount_limit: 10,
  },
  'master@example.com': {
    master: true,
    unlimited_discount: true,
    discount_limit: 0,
  },
  'ilimitado@example.com': {
    master: false,
    unlimited_discount: true,
    discount_limit: 0,
  },
}

export const discount_authorization_handlers = [
  // Falls through (returns undefined) for the default staff account.
  http.post(`${BASE_URL}/auth/login`, async ({ request }) => {
    const body = (await request.clone().json()) as {
      email: string
      password: string
    }
    const policy = users_with_policy[body.email]
    if (!policy || body.password !== 'password123') return undefined

    return HttpResponse.json({
      user: {
        id: `user-${body.email}`,
        nome_completo: 'Usuário com Política',
        email: body.email,
        hotel_id: 'hotel-1',
        grupos_ids: null,
        ...policy,
      },
      hotel: {
        id: 'hotel-1',
        nome_hotel: 'Hotel Teste',
        nome_fantasia: 'Hotel Teste',
        cnpj: '00.000.000/0001-00',
      },
      message: 'Login realizado com sucesso',
      rotas: menu_rotas_fixture,
    })
  }),

  http.post(`${BASE_URL}/auth/discount-authorizations`, async ({ request }) => {
    const body = (await request.json()) as {
      master_user_id: string
      password: string
    }
    if (![MASTER_MARIA_ID, MASTER_CARLOS_ID].includes(body.master_user_id)) {
      return HttpResponse.json(
        { message: 'Usuário não encontrado.' },
        { status: 404 }
      )
    }
    if (body.password !== VALID_MASTER_PASSWORD) {
      return HttpResponse.json(
        { message: 'Credenciais inválidas' },
        { status: 401 }
      )
    }
    return HttpResponse.json({
      token: DISCOUNT_AUTHORIZATION_TOKEN,
      expires_at: '2099-01-01T00:05:00.000Z',
    })
  }),
]
