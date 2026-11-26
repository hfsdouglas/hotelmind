import type { Grupo } from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'

const BASE_URL = 'http://localhost:3000'

interface RotaMock {
  id: string
  modulo: string
  recurso: string
  rota: string
  icone: string | null
  ordem: number
  ativo: boolean
}

const rotas: RotaMock[] = [
  {
    id: 'rota-1',
    modulo: 'Administração',
    recurso: 'Usuários',
    rota: '/usuarios',
    icone: null,
    ordem: 1,
    ativo: true,
  },
  {
    id: 'rota-2',
    modulo: 'Administração',
    recurso: 'Grupos',
    rota: '/grupos',
    icone: null,
    ordem: 2,
    ativo: true,
  },
]

// In-memory store lives for the page lifetime (reset on full reload), which is
// enough for create/edit flows that navigate client-side.
// Spec 042: policy fields (also present in the contract once T002 lands).
type GroupWithDiscount = Grupo & {
  discount_limit: number
  unlimited_discount_allowed: boolean
}

// Id of a group that belongs to another hotel: tenant scoping makes the API
// answer 404 for it (used by the cross-hotel e2e/spec scenarios).
export const OTHER_HOTEL_GROUP_ID = 'grupo-hotel-b'

const grupos: GroupWithDiscount[] = []
const grupos_rotas = new Map<string, string[]>()

function meta(total: number) {
  return { pagina: 1, limite: 50, total, ultima_pagina: 1 }
}

function not_found() {
  return HttpResponse.json({ message: 'Não encontrado' }, { status: 404 })
}

export const grupos_handlers = [
  http.get(`${BASE_URL}/rotas`, () => HttpResponse.json(rotas)),

  http.get(`${BASE_URL}/grupos`, ({ request }) => {
    const busca = new URL(request.url).searchParams.get('busca')?.toLowerCase()
    const data = busca
      ? grupos.filter(g => g.grupo.toLowerCase().includes(busca))
      : grupos
    return HttpResponse.json({ data, meta: meta(data.length) })
  }),

  http.post(`${BASE_URL}/grupos`, async ({ request }) => {
    const body = (await request.json()) as Partial<GroupWithDiscount>
    if (grupos.some(g => g.grupo === body.grupo)) {
      return HttpResponse.json({ message: 'Conflito' }, { status: 409 })
    }
    const novo: GroupWithDiscount = {
      id: `grupo-${grupos.length + 1}`,
      hotel_id: 'hotel-1',
      grupo: body.grupo ?? '',
      descricao: body.descricao ?? null,
      status: body.status ?? 'S',
      master: body.master ?? 'N',
      discount_limit: body.discount_limit ?? 0,
      unlimited_discount_allowed: body.unlimited_discount_allowed ?? false,
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
    }
    grupos.push(novo)
    return HttpResponse.json(novo, { status: 201 })
  }),

  http.get(`${BASE_URL}/grupos/:id`, ({ params }) => {
    if (params.id === OTHER_HOTEL_GROUP_ID) return not_found()
    const grupo = grupos.find(g => g.id === params.id)
    return grupo ? HttpResponse.json(grupo) : not_found()
  }),

  http.put(`${BASE_URL}/grupos/:id`, async ({ params, request }) => {
    if (params.id === OTHER_HOTEL_GROUP_ID) return not_found()
    const index = grupos.findIndex(g => g.id === params.id)
    if (index === -1) return not_found()
    const body = (await request.json()) as Partial<GroupWithDiscount>
    grupos[index] = { ...grupos[index], ...body }
    return HttpResponse.json(grupos[index])
  }),

  http.get(`${BASE_URL}/grupos/:id/rotas`, ({ params }) => {
    const ids = grupos_rotas.get(String(params.id)) ?? []
    return HttpResponse.json(rotas.filter(r => ids.includes(r.id)))
  }),

  http.put(`${BASE_URL}/grupos/:id/rotas`, async ({ params, request }) => {
    const body = (await request.json()) as { rota_ids: string[] }
    grupos_rotas.set(String(params.id), body.rota_ids)
    return HttpResponse.json(rotas.filter(r => body.rota_ids.includes(r.id)))
  }),
]
