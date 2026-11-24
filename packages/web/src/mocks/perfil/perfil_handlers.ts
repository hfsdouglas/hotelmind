import type { Perfil, UpdatePerfilPayload } from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'

const BASE_URL = 'http://localhost:3000'

export const perfil_fixture: Perfil = {
  id: 'user-1',
  nome_completo: 'Test User',
  email: 'test@example.com',
  avatar: null,
}

let perfil_state: Perfil = { ...perfil_fixture }

export function reset_perfil_state() {
  perfil_state = { ...perfil_fixture }
}

export const perfil_handlers = [
  http.get(`${BASE_URL}/perfil`, () => HttpResponse.json(perfil_state)),

  http.put(`${BASE_URL}/perfil`, async ({ request }) => {
    const body = (await request.json()) as UpdatePerfilPayload

    if (body.senha_atual === 'senha-errada') {
      return HttpResponse.json(
        { message: 'Senha atual incorreta.' },
        { status: 422 }
      )
    }

    if ('avatar' in body) {
      perfil_state = { ...perfil_state, avatar: body.avatar ?? null }
    }
    return HttpResponse.json(perfil_state)
  }),
]
