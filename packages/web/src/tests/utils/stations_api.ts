import type {
  DiningTable,
  DiningTableInput,
  Station,
  StationSummary,
} from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'
import { server } from '@/mocks/server'

export const STATIONS_URL = 'http://localhost:3000/stations'

export const STATION_NOT_FOUND_MESSAGE = 'Estação não encontrada.'
export const STATION_CONFLICT_MESSAGE =
  'Já existe uma estação com esta descrição.'
export const STATION_HAS_TABLES_MESSAGE =
  'A estação possui mesas. Remova as mesas do mapa ou desative a estação.'

/** Id of a station that belongs to another hotel: the API answers 404. */
export const OTHER_HOTEL_STATION_ID = 'station-other-hotel'

const TIMESTAMP = '2026-11-28T12:00:00.000Z'

export function make_table(overrides: Partial<DiningTable> = {}): DiningTable {
  return {
    id: 'table-1',
    identificacao: 'Varanda',
    lugares: 4,
    formato: 'QUADRADA',
    posicao_x: 0,
    posicao_y: 0,
    rotacao: 0,
    ...overrides,
  }
}

export function make_station(
  overrides: Partial<Omit<Station, 'total_mesas'>> = {}
): Station {
  const mesas = overrides.mesas ?? []
  return {
    id: 'station-1',
    descricao: 'Restaurante',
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

export function to_summary({
  mesas: _mesas,
  ...station
}: Station): StationSummary {
  return station
}

/** Default store: Restaurante (2 tables, active) and Bar da Piscina (no tables, inactive). */
export function default_stations(): Station[] {
  return [
    make_station({
      id: 'station-1',
      descricao: 'Restaurante',
      mesas: [
        make_table({ id: 'table-1', identificacao: 'Varanda' }),
        make_table({ id: 'table-2', identificacao: 'Janela', posicao_x: 4 }),
      ],
    }),
    make_station({
      id: 'station-2',
      descricao: 'Bar da Piscina',
      ativa: false,
    }),
  ]
}

export interface RecordedRequest {
  method: string
  url: URL
  body?: unknown
}

type StationBody = {
  descricao: string
  mapa_colunas?: number
  mapa_linhas?: number
  mesas?: DiningTableInput[]
}

function with_ids(mesas: DiningTableInput[] = []): DiningTable[] {
  return mesas.map((mesa, index) => ({
    ...mesa,
    id: mesa.id ?? `table-new-${index + 1}`,
    rotacao: mesa.rotacao ?? 0,
  }))
}

/**
 * Overrides the `/stations` endpoints with an in-memory store scoped to the
 * logged-in hotel, recording every request. Ids outside the store (e.g.
 * OTHER_HOTEL_STATION_ID) answer 404, as the API does for another hotel.
 */
export function use_stations_api(seed: Station[] = default_stations()) {
  const store = [...seed]
  const requests: RecordedRequest[] = []

  const find = (id: unknown) => store.find(s => s.id === String(id))
  const not_found = () =>
    HttpResponse.json({ message: STATION_NOT_FOUND_MESSAGE }, { status: 404 })
  const duplicated = (descricao: string, except?: string) =>
    store.some(
      s =>
        s.id !== except &&
        s.descricao.toLowerCase() === descricao.trim().toLowerCase()
    )

  server.use(
    http.get(STATIONS_URL, ({ request }) => {
      const url = new URL(request.url)
      requests.push({ method: 'GET', url })
      const pagina = Number(url.searchParams.get('pagina') ?? 1)
      const limite = Number(url.searchParams.get('limite') ?? 50)
      const busca = url.searchParams.get('busca')?.toLowerCase() ?? ''
      const ativa = url.searchParams.get('ativa')
      const filtered = store.filter(
        s =>
          s.descricao.toLowerCase().includes(busca) &&
          (ativa === null || String(s.ativa) === ativa)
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

    http.get(`${STATIONS_URL}/:id`, ({ request, params }) => {
      requests.push({ method: 'GET', url: new URL(request.url) })
      const station = find(params.id)
      return station ? HttpResponse.json(station) : not_found()
    }),

    http.post(STATIONS_URL, async ({ request }) => {
      const body = (await request.json()) as StationBody
      requests.push({ method: 'POST', url: new URL(request.url), body })
      if (duplicated(body.descricao)) {
        return HttpResponse.json(
          { message: STATION_CONFLICT_MESSAGE },
          { status: 409 }
        )
      }
      const station = make_station({
        id: `station-new-${store.length + 1}`,
        descricao: body.descricao.trim(),
        mapa_colunas: body.mapa_colunas ?? 20,
        mapa_linhas: body.mapa_linhas ?? 12,
        mesas: with_ids(body.mesas),
      })
      store.push(station)
      return HttpResponse.json(station, { status: 201 })
    }),

    http.put(`${STATIONS_URL}/:id`, async ({ request, params }) => {
      const body = (await request.json()) as StationBody
      requests.push({ method: 'PUT', url: new URL(request.url), body })
      const current = find(params.id)
      if (!current) return not_found()
      if (duplicated(body.descricao, current.id)) {
        return HttpResponse.json(
          { message: STATION_CONFLICT_MESSAGE },
          { status: 409 }
        )
      }
      const updated = make_station({
        ...current,
        descricao: body.descricao.trim(),
        mapa_colunas: body.mapa_colunas ?? current.mapa_colunas,
        mapa_linhas: body.mapa_linhas ?? current.mapa_linhas,
        mesas: with_ids(body.mesas),
      })
      store.splice(store.indexOf(current), 1, updated)
      return HttpResponse.json(updated)
    }),

    http.patch(`${STATIONS_URL}/:id/:action`, ({ request, params }) => {
      requests.push({ method: 'PATCH', url: new URL(request.url) })
      const current = find(params.id)
      if (!current) return not_found()
      const updated = { ...current, ativa: params.action === 'activate' }
      store.splice(store.indexOf(current), 1, updated)
      return HttpResponse.json(updated)
    }),

    http.delete(`${STATIONS_URL}/:id`, ({ request, params }) => {
      requests.push({ method: 'DELETE', url: new URL(request.url) })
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
    })
  )

  return { store, requests }
}
