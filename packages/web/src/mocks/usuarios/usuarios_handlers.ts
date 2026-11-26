import type { Usuario } from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'

const BASE_URL = 'http://localhost:3000'

function make_usuario(overrides: Partial<Usuario> = {}): Usuario {
  return {
    id: 'usuario-1',
    hotel_id: 'hotel-1',
    nome_completo: 'Maria Recepcionista',
    email: 'maria@hotelteste.com',
    nascimento: '1990-05-10T00:00:00.000Z',
    genero: 'Feminino',
    celular: '11999998888',
    cpf: '12345678901',
    rg: null,
    grupos_ids: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

const usuarios: Usuario[] = [
  make_usuario(),
  make_usuario({
    id: 'usuario-2',
    nome_completo: 'Carlos Gerente',
    email: 'carlos@hotelteste.com',
    cpf: '10987654321',
    celular: '11988887777',
  }),
]

// Spec 042: master users of the session hotel (id and name only, never other hotels).
export const MASTER_MARIA_ID = '00000000-0000-4000-8000-0000000000b1'
export const MASTER_CARLOS_ID = '00000000-0000-4000-8000-0000000000b2'
export const MASTER_OTHER_HOTEL_NAME = 'Mario do Outro Hotel'

export const masters_current_hotel = [
  { id: MASTER_MARIA_ID, nome_completo: 'Maria Gerente' },
  { id: MASTER_CARLOS_ID, nome_completo: 'Carlos Diretor' },
]

function meta(total: number) {
  return { pagina: 1, limite: 50, total, ultima_pagina: 1 }
}

// In-memory store lives for the page lifetime (reset on full reload), which is
// enough for create/edit flows that navigate client-side.
export const usuarios_handlers = [
  // Must be declared before `/usuarios/:id`
  http.get(`${BASE_URL}/usuarios/masters`, () =>
    HttpResponse.json({ data: masters_current_hotel })
  ),

  http.get(`${BASE_URL}/usuarios`, ({ request }) => {
    const busca = new URL(request.url).searchParams.get('busca')?.toLowerCase()
    const data = busca
      ? usuarios.filter(u => u.nome_completo.toLowerCase().includes(busca))
      : usuarios
    return HttpResponse.json({ data, meta: meta(data.length) })
  }),

  http.get(`${BASE_URL}/usuarios/:id`, ({ params }) => {
    const usuario = usuarios.find(u => u.id === params.id)
    if (!usuario) {
      return HttpResponse.json({ message: 'Não encontrado' }, { status: 404 })
    }
    return HttpResponse.json(usuario)
  }),

  http.post(`${BASE_URL}/usuarios`, async ({ request }) => {
    const body = (await request.json()) as Partial<Usuario>
    if (usuarios.some(u => u.email === body.email)) {
      return HttpResponse.json({ message: 'Conflito' }, { status: 409 })
    }
    const novo = make_usuario({
      ...body,
      id: `usuario-${usuarios.length + 1}`,
    })
    usuarios.push(novo)
    return HttpResponse.json(novo, { status: 201 })
  }),

  http.put(`${BASE_URL}/usuarios/:id`, async ({ params, request }) => {
    const index = usuarios.findIndex(u => u.id === params.id)
    if (index === -1) {
      return HttpResponse.json({ message: 'Não encontrado' }, { status: 404 })
    }
    const body = (await request.json()) as Partial<Usuario>
    usuarios[index] = { ...usuarios[index], ...body }
    return HttpResponse.json(usuarios[index])
  }),
]
