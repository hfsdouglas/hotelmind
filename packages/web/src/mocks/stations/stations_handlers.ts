import type {
  DiningTable,
  DiningTableInput,
  Station,
  StationSummary,
} from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'

const BASE_URL = 'http://localhost:3000'
const STATIONS_URL = `${BASE_URL}/stations`

// The mock API answers as the hotel of the logged-in user. The station of
// another hotel stays in the store only to prove tenant scoping (never
// listed, 404 by id).
const CURRENT_HOTEL_ID = 'hotel-1'
const OTHER_HOTEL_ID = 'hotel-2'

export const OTHER_HOTEL_STATION_ID = 'station-other-hotel'
export const STATION_NOT_FOUND_MESSAGE = 'Estação não encontrada.'
export const STATION_CONFLICT_MESSAGE =
  'Já existe uma estação com esta descrição.'
export const STATION_HAS_TABLES_MESSAGE =
  'A estação possui mesas. Remova as mesas do mapa ou desative a estação.'

type StoredStation = Station & { hotel_id: string }

interface StationBody {
  descricao?: string
  mapa_colunas?: number
  mapa_linhas?: number
  mesas?: DiningTableInput[]
}

const TIMESTAMP = '2026-11-28T12:00:00.000Z'
let next_id = 1

function new_id(prefix: string) {
  next_id += 1
  return `${prefix}-${Date.now().toString(36)}-${next_id}`
}

function table(overrides: Partial<DiningTable> & Pick<DiningTable, 'id'>) {
  return {
    identificacao: 'Mesa',
    lugares: 4,
    formato: 'QUADRADA' as const,
    posicao_x: 0,
    posicao_y: 0,
    rotacao: 0 as const,
    ...overrides,
  }
}

function station(
  overrides: Partial<StoredStation> & Pick<Station, 'id' | 'descricao'>
): StoredStation {
  const mesas = overrides.mesas ?? []
  return {
    hotel_id: CURRENT_HOTEL_ID,
    mapa_colunas: 20,
    mapa_linhas: 12,
    ativa: true,
    created_at: TIMESTAMP,
    updated_at: TIMESTAMP,
    ...overrides,
    mesas,
    total_mesas: mesas.length,
  }
}

function seed(): StoredStation[] {
  return [
    station({
      id: 'station-1',
      descricao: 'Restaurante',
      mesas: [
        table({ id: 'table-1', identificacao: 'Varanda' }),
        table({ id: 'table-2', identificacao: 'Janela', posicao_x: 4 }),
      ],
    }),
    station({ id: 'station-2', descricao: 'Bar da Piscina', ativa: false }),
    station({
      id: OTHER_HOTEL_STATION_ID,
      hotel_id: OTHER_HOTEL_ID,
      descricao: 'Restaurante Outro Hotel',
    }),
  ]
}

let store = seed()

/** Restores the seeded store; called after each Vitest test. */
export function reset_stations_store() {
  store = seed()
}

function to_summary({
  hotel_id: _hotel_id,
  mesas: _mesas,
  ...summary
}: StoredStation): StationSummary {
  return summary
}

function to_station({ hotel_id: _hotel_id, ...rest }: StoredStation): Station {
  return rest
}

function find(id: unknown) {
  return store.find(s => s.id === String(id) && s.hotel_id === CURRENT_HOTEL_ID)
}

const not_found = () =>
  HttpResponse.json({ message: STATION_NOT_FOUND_MESSAGE }, { status: 404 })
const bad_request = (message: string) =>
  HttpResponse.json({ message }, { status: 400 })

function is_duplicated(descricao: string, except?: string) {
  const key = descricao.toLowerCase()
  return store.some(
    s =>
      s.hotel_id === CURRENT_HOTEL_ID &&
      s.id !== except &&
      s.descricao.toLowerCase() === key
  )
}

/** Tables with ids not owned by `owned` are rejected like the API (400). */
function resolve_tables(
  mesas: DiningTableInput[] = [],
  owned: DiningTable[] = []
): DiningTable[] | null {
  const owned_ids = new Set(owned.map(m => m.id))
  if (mesas.some(m => m.id !== undefined && !owned_ids.has(m.id))) return null
  return mesas.map(m => ({
    ...m,
    id: m.id ?? new_id('table'),
    rotacao: m.rotacao ?? 0,
  }))
}

export const stations_handlers = [
  http.get(STATIONS_URL, ({ request }) => {
    const url = new URL(request.url)
    const pagina = Number(url.searchParams.get('pagina') ?? 1)
    const limite = Number(url.searchParams.get('limite') ?? 50)
    const busca = url.searchParams.get('busca')?.trim().toLowerCase() ?? ''
    const ativa = url.searchParams.get('ativa')
    const ordenar_por =
      url.searchParams.get('ordenar_por') === 'created_at'
        ? 'created_at'
        : 'descricao'
    const factor = url.searchParams.get('direcao') === 'desc' ? -1 : 1

    const filtered = store
      .filter(s => s.hotel_id === CURRENT_HOTEL_ID)
      .filter(s => s.descricao.toLowerCase().includes(busca))
      .filter(s => ativa === null || String(s.ativa) === ativa)
      .sort(
        (a, b) => factor * a[ordenar_por].localeCompare(b[ordenar_por], 'pt-BR')
      )
    const start = (pagina - 1) * limite

    return HttpResponse.json({
      data: filtered.slice(start, start + limite).map(to_summary),
      meta: {
        pagina,
        limite,
        total: filtered.length,
        ultima_pagina: Math.max(1, Math.ceil(filtered.length / limite)),
      },
    })
  }),

  http.get(`${STATIONS_URL}/:id`, ({ params }) => {
    const current = find(params.id)
    return current ? HttpResponse.json(to_station(current)) : not_found()
  }),

  http.post(STATIONS_URL, async ({ request }) => {
    const body = (await request.json()) as StationBody
    const descricao = body.descricao?.trim() ?? ''
    if (!descricao) return bad_request('Descrição é obrigatória.')
    if (is_duplicated(descricao)) {
      return HttpResponse.json(
        { message: STATION_CONFLICT_MESSAGE },
        { status: 409 }
      )
    }
    const mesas = resolve_tables(body.mesas)
    if (!mesas) return bad_request('Mesas de uma nova estação não têm id.')

    const now = new Date().toISOString()
    const created = station({
      id: new_id('station'),
      descricao,
      mapa_colunas: body.mapa_colunas ?? 20,
      mapa_linhas: body.mapa_linhas ?? 12,
      mesas,
      created_at: now,
      updated_at: now,
    })
    store.push(created)
    return HttpResponse.json(to_station(created), { status: 201 })
  }),

  http.put(`${STATIONS_URL}/:id`, async ({ request, params }) => {
    const current = find(params.id)
    if (!current) return not_found()
    const body = (await request.json()) as StationBody
    const descricao = body.descricao?.trim() ?? ''
    if (!descricao) return bad_request('Descrição é obrigatória.')
    if (is_duplicated(descricao, current.id)) {
      return HttpResponse.json(
        { message: STATION_CONFLICT_MESSAGE },
        { status: 409 }
      )
    }
    const mesas = resolve_tables(body.mesas, current.mesas)
    if (!mesas) return bad_request('Mesa não pertence a esta estação.')

    const updated = station({
      ...current,
      descricao,
      mapa_colunas: body.mapa_colunas ?? current.mapa_colunas,
      mapa_linhas: body.mapa_linhas ?? current.mapa_linhas,
      mesas,
      updated_at: new Date().toISOString(),
    })
    store.splice(store.indexOf(current), 1, updated)
    return HttpResponse.json(to_station(updated))
  }),

  http.patch(`${STATIONS_URL}/:id/:action`, ({ params }) => {
    const current = find(params.id)
    if (!current) return not_found()
    const updated = { ...current, ativa: params.action === 'activate' }
    store.splice(store.indexOf(current), 1, updated)
    return HttpResponse.json(to_station(updated))
  }),

  http.delete(`${STATIONS_URL}/:id`, ({ params }) => {
    const current = find(params.id)
    if (!current) return not_found()
    if (current.mesas.length > 0) {
      return HttpResponse.json(
        { message: STATION_HAS_TABLES_MESSAGE },
        { status: 409 }
      )
    }
    store.splice(store.indexOf(current), 1)
    return new HttpResponse(null, { status: 204 })
  }),
]
