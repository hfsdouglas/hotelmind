import fastifyCookie from '@fastify/cookie'
import { fastifyJwt } from '@fastify/jwt'
import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InMemoryStationRepository } from '@/core/repositories/stations/in-memory/in_memory_station_repository'
import authPlugin from '@/plugins/auth_plugin'
import { stations_routes } from '@/routes/stations/stations_routes'

const HOTEL_ID = 'hotel-001'
const HOTEL_B_ID = 'hotel-002'
const USER_ID = 'user-001'
const TEST_SECRET = 'test-jwt-secret'
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000'

let stationRepo: InMemoryStationRepository

vi.mock('@/lib/prisma', () => ({ db: {} }))

vi.mock(
  '@/core/repositories/stations/implementation/postgres_station_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function
    PostgresStationRepository: vi.fn().mockImplementation(function () {
      return stationRepo
    }),
  })
)

async function build_app(): Promise<FastifyInstance> {
  const app = fastify().withTypeProvider<ZodTypeProvider>()
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  await app.register(fastifyCookie)
  await app.register(fastifyJwt, {
    secret: TEST_SECRET,
    cookie: { cookieName: 'token', signed: false },
  })
  await app.register(authPlugin)
  await app.register(stations_routes)
  await app.ready()

  return app
}

function make_token(app: FastifyInstance, hotelId = HOTEL_ID) {
  return app.jwt.sign(
    {
      sub: USER_ID,
      user: { hotelId, nomecompleto: 'Gestor', email: 'g@hotel.com' },
    },
    { expiresIn: '1h' }
  )
}

function square(identificacao: string, posicao_x: number, posicao_y = 0) {
  return {
    identificacao,
    lugares: 4,
    formato: 'QUADRADA' as const,
    posicao_x,
    posicao_y,
    rotacao: 0 as const,
  }
}

/** Seeds a station straight in the in-memory repository. */
function seed_station(
  hotel_id: string,
  descricao: string,
  mesas: ReturnType<typeof square>[] = []
) {
  return stationRepo.create(hotel_id, {
    descricao,
    mapa_colunas: 20,
    mapa_linhas: 12,
    mesas,
  })
}

function descriptions(body: { data: { descricao: string }[] }) {
  return body.data.map(s => s.descricao)
}

describe('stations_routes', () => {
  let app: FastifyInstance
  let token: string
  let token_b: string

  beforeEach(async () => {
    stationRepo = new InMemoryStationRepository()
    app = await build_app()
    token = make_token(app)
    token_b = make_token(app, HOTEL_B_ID)
  })

  describe('authentication (CA10)', () => {
    it.each([
      ['GET', '/stations'],
      ['POST', '/stations'],
      ['GET', `/stations/${UNKNOWN_ID}`],
      ['PUT', `/stations/${UNKNOWN_ID}`],
      ['PATCH', `/stations/${UNKNOWN_ID}/activate`],
      ['PATCH', `/stations/${UNKNOWN_ID}/deactivate`],
      ['DELETE', `/stations/${UNKNOWN_ID}`],
    ] as const)('returns 401 on %s %s without JWT', async (method, url) => {
      const res = await app.inject({
        method,
        url,
        payload:
          method === 'POST' || method === 'PUT'
            ? { descricao: 'Bar', mapa_colunas: 20, mapa_linhas: 12, mesas: [] }
            : undefined,
      })

      expect(res.statusCode).toBe(401)
    })
  })

  describe('GET /stations (CA01)', () => {
    it('returns the paginated list with the root contract meta and the table count', async () => {
      await seed_station(HOTEL_ID, 'Restaurante', [
        square('M1', 0),
        square('M2', 2),
      ])
      await seed_station(HOTEL_ID, 'Bar')
      await seed_station(HOTEL_ID, 'Lounge')

      const res = await app.inject({
        method: 'GET',
        url: '/stations?pagina=1&limite=2&ordenar_por=descricao&direcao=asc',
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(descriptions(body)).toEqual(['Bar', 'Lounge'])
      expect(body.meta).toEqual({
        pagina: 1,
        limite: 2,
        total: 3,
        ultima_pagina: 2,
      })
      expect(body.data[0]).toMatchObject({
        descricao: 'Bar',
        ativa: true,
        total_mesas: 0,
        mapa_colunas: 20,
        mapa_linhas: 12,
      })
      expect(body.data[0]).not.toHaveProperty('hotel_id')
    })

    it('reports total_mesas of a station with tables', async () => {
      await seed_station(HOTEL_ID, 'Restaurante', [
        square('M1', 0),
        square('M2', 2),
      ])

      const res = await app.inject({
        method: 'GET',
        url: '/stations',
        cookies: { token },
      })

      expect(res.json().data[0].total_mesas).toBe(2)
    })

    it('defaults to pagina 1 and limite 50', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/stations',
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().meta).toMatchObject({ pagina: 1, limite: 50 })
    })

    it('rejects a limite above 250 with 400', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/stations?limite=251',
        cookies: { token },
      })

      expect(res.statusCode).toBe(400)
    })

    it('searches the description case-insensitively', async () => {
      await seed_station(HOTEL_ID, 'Bar da Piscina')
      await seed_station(HOTEL_ID, 'Restaurante')

      const res = await app.inject({
        method: 'GET',
        url: '/stations?busca=PISCINA',
        cookies: { token },
      })

      expect(descriptions(res.json())).toEqual(['Bar da Piscina'])
    })

    it('filters by ativa', async () => {
      const bar = await seed_station(HOTEL_ID, 'Bar')
      await stationRepo.set_active(HOTEL_ID, bar.id, false)
      await seed_station(HOTEL_ID, 'Restaurante')

      const inactive = await app.inject({
        method: 'GET',
        url: '/stations?ativa=false',
        cookies: { token },
      })
      const active = await app.inject({
        method: 'GET',
        url: '/stations?ativa=true',
        cookies: { token },
      })

      expect(descriptions(inactive.json())).toEqual(['Bar'])
      expect(descriptions(active.json())).toEqual(['Restaurante'])
    })

    it('lists only the stations of the JWT hotel (CA09)', async () => {
      await seed_station(HOTEL_ID, 'Restaurante A')
      await seed_station(HOTEL_B_ID, 'Restaurante B')

      const res = await app.inject({
        method: 'GET',
        url: '/stations',
        cookies: { token: token_b },
      })

      expect(descriptions(res.json())).toEqual(['Restaurante B'])
      expect(res.json().meta.total).toBe(1)
    })

    it('never finds another hotel station through the search (CA09)', async () => {
      await seed_station(HOTEL_ID, 'Restaurante A')

      const res = await app.inject({
        method: 'GET',
        url: '/stations?busca=restaurante',
        cookies: { token: token_b },
      })

      expect(res.json().data).toEqual([])
    })
  })

  describe('POST /stations (CA02, CA05)', () => {
    it('creates an active station with the default 20x12 map and returns 201', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/stations',
        cookies: { token },
        payload: { descricao: '  Restaurante  ' },
      })

      expect(res.statusCode).toBe(201)
      expect(res.json()).toMatchObject({
        id: expect.any(String),
        descricao: 'Restaurante',
        mapa_colunas: 20,
        mapa_linhas: 12,
        ativa: true,
        total_mesas: 0,
        mesas: [],
      })
    })

    it('creates the tables together with the station', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/stations',
        cookies: { token },
        payload: {
          descricao: 'Restaurante',
          mapa_colunas: 30,
          mapa_linhas: 15,
          mesas: [
            {
              identificacao: 'M1',
              lugares: 4,
              formato: 'QUADRADA',
              posicao_x: 0,
              posicao_y: 0,
            },
            {
              identificacao: 'Varanda',
              lugares: 8,
              formato: 'RETANGULAR',
              posicao_x: 2,
              posicao_y: 0,
              rotacao: 90,
            },
          ],
        },
      })

      expect(res.statusCode).toBe(201)
      const body = res.json()
      expect(body.total_mesas).toBe(2)
      expect(body.mesas).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ identificacao: 'M1', rotacao: 0 }),
          expect.objectContaining({
            identificacao: 'Varanda',
            formato: 'RETANGULAR',
            rotacao: 90,
          }),
        ])
      )
    })

    it('stores the station in the JWT hotel, ignoring a hotel_id in the body', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/stations',
        cookies: { token },
        payload: { descricao: 'Bar', hotel_id: HOTEL_B_ID },
      })

      const id = res.json().id
      expect(await stationRepo.find_by_id(HOTEL_ID, id)).not.toBeNull()
      expect(await stationRepo.find_by_id(HOTEL_B_ID, id)).toBeNull()
    })

    it('returns 409 for a duplicated description ignoring case', async () => {
      await seed_station(HOTEL_ID, 'Bar')

      const res = await app.inject({
        method: 'POST',
        url: '/stations',
        cookies: { token },
        payload: { descricao: 'bar' },
      })

      expect(res.statusCode).toBe(409)
      expect(res.json().message).toEqual(expect.any(String))
    })

    it('accepts a description used only by another hotel', async () => {
      await seed_station(HOTEL_B_ID, 'Bar')

      const res = await app.inject({
        method: 'POST',
        url: '/stations',
        cookies: { token },
        payload: { descricao: 'Bar' },
      })

      expect(res.statusCode).toBe(201)
    })

    const table = {
      identificacao: 'M1',
      lugares: 4,
      formato: 'QUADRADA',
      posicao_x: 0,
      posicao_y: 0,
    }

    it.each([
      ['a missing description', {}],
      ['an empty description', { descricao: '   ' }],
      ['a description longer than 100', { descricao: 'a'.repeat(101) }],
      ['columns below 8', { descricao: 'Bar', mapa_colunas: 7 }],
      ['columns above 60', { descricao: 'Bar', mapa_colunas: 61 }],
      ['rows below 6', { descricao: 'Bar', mapa_linhas: 5 }],
      ['rows above 40', { descricao: 'Bar', mapa_linhas: 41 }],
      [
        'a table outside the map',
        { descricao: 'Bar', mesas: [{ ...table, posicao_x: 19 }] },
      ],
      [
        'overlapping tables',
        {
          descricao: 'Bar',
          mesas: [table, { ...table, identificacao: 'M2', posicao_x: 1 }],
        },
      ],
      [
        'a duplicated table identification',
        {
          descricao: 'Bar',
          mesas: [table, { ...table, identificacao: ' m1 ', posicao_x: 2 }],
        },
      ],
      ['0 seats', { descricao: 'Bar', mesas: [{ ...table, lugares: 0 }] }],
      ['21 seats', { descricao: 'Bar', mesas: [{ ...table, lugares: 21 }] }],
      [
        'an invalid shape',
        { descricao: 'Bar', mesas: [{ ...table, formato: 'OVAL' }] },
      ],
      [
        'an invalid rotation',
        { descricao: 'Bar', mesas: [{ ...table, rotacao: 45 }] },
      ],
      [
        'more than 200 tables',
        {
          descricao: 'Bar',
          mapa_colunas: 60,
          mapa_linhas: 40,
          mesas: Array.from({ length: 201 }, (_, i) => ({
            ...table,
            identificacao: `M${i + 1}`,
            posicao_x: (i % 30) * 2,
            posicao_y: Math.floor(i / 30) * 2,
          })),
        },
      ],
    ])('returns 400 for %s and creates nothing', async (_case, payload) => {
      const res = await app.inject({
        method: 'POST',
        url: '/stations',
        cookies: { token },
        payload,
      })

      expect(res.statusCode).toBe(400)
      const list = await stationRepo.list(HOTEL_ID, { pagina: 1, limite: 50 })
      expect(list.meta.total).toBe(0)
    })
  })

  describe('GET /stations/:id (CA03)', () => {
    it('returns the station with its tables', async () => {
      const station = await seed_station(HOTEL_ID, 'Restaurante', [
        square('M1', 0),
      ])

      const res = await app.inject({
        method: 'GET',
        url: `/stations/${station.id}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json()).toMatchObject({
        id: station.id,
        descricao: 'Restaurante',
        total_mesas: 1,
        mesas: [expect.objectContaining({ identificacao: 'M1' })],
      })
    })

    it('returns 404 for an unknown id', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/stations/${UNKNOWN_ID}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(404)
      expect(res.json().message).toEqual(expect.any(String))
    })

    it('returns 400 for an id that is not a uuid', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/stations/not-a-uuid',
        cookies: { token },
      })

      expect(res.statusCode).toBe(400)
    })

    it('returns 404 for a station of another hotel (CA09)', async () => {
      const station = await seed_station(HOTEL_ID, 'Restaurante A')

      const res = await app.inject({
        method: 'GET',
        url: `/stations/${station.id}`,
        cookies: { token: token_b },
      })

      expect(res.statusCode).toBe(404)
    })
  })

  describe('PUT /stations/:id (CA04, CA05, CA06)', () => {
    it('replaces the tables: updates with id, creates without id, removes the absent ones', async () => {
      const station = await seed_station(HOTEL_ID, 'Restaurante', [
        square('M1', 0),
        square('M2', 2),
      ])
      const m1 = station.mesas.find(m => m.identificacao === 'M1')?.id

      const res = await app.inject({
        method: 'PUT',
        url: `/stations/${station.id}`,
        cookies: { token },
        payload: {
          descricao: 'Restaurante Principal',
          mapa_colunas: 24,
          mapa_linhas: 14,
          mesas: [{ ...square('M1', 10, 5), id: m1 }, square('Nova', 0, 8)],
        },
      })

      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body).toMatchObject({
        descricao: 'Restaurante Principal',
        mapa_colunas: 24,
        mapa_linhas: 14,
        total_mesas: 2,
      })
      expect(body.mesas).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: m1, posicao_x: 10, posicao_y: 5 }),
          expect.objectContaining({ identificacao: 'Nova' }),
        ])
      )
      expect(
        body.mesas.map((m: { identificacao: string }) => m.identificacao)
      ).not.toContain('M2')
    })

    it('returns 400 and changes nothing when shrinking the map leaves a table outside', async () => {
      const station = await seed_station(HOTEL_ID, 'Restaurante', [
        square('Canto', 18, 10),
      ])

      const res = await app.inject({
        method: 'PUT',
        url: `/stations/${station.id}`,
        cookies: { token },
        payload: {
          descricao: 'Restaurante',
          mapa_colunas: 10,
          mapa_linhas: 12,
          mesas: station.mesas,
        },
      })

      expect(res.statusCode).toBe(400)
      expect(
        (await stationRepo.find_by_id(HOTEL_ID, station.id))?.mapa_colunas
      ).toBe(20)
    })

    it('returns 400 and changes nothing for overlapping tables', async () => {
      const station = await seed_station(HOTEL_ID, 'Restaurante', [
        square('M1', 0),
      ])
      const before = await stationRepo.find_by_id(HOTEL_ID, station.id)

      const res = await app.inject({
        method: 'PUT',
        url: `/stations/${station.id}`,
        cookies: { token },
        payload: {
          descricao: 'Outro Nome',
          mapa_colunas: 20,
          mapa_linhas: 12,
          mesas: [...station.mesas, square('M2', 1, 1)],
        },
      })

      expect(res.statusCode).toBe(400)
      expect(await stationRepo.find_by_id(HOTEL_ID, station.id)).toEqual(before)
    })

    it('returns 400 for a missing mesas array', async () => {
      const station = await seed_station(HOTEL_ID, 'Restaurante')

      const res = await app.inject({
        method: 'PUT',
        url: `/stations/${station.id}`,
        cookies: { token },
        payload: {
          descricao: 'Restaurante',
          mapa_colunas: 20,
          mapa_linhas: 12,
        },
      })

      expect(res.statusCode).toBe(400)
    })

    it('returns 409 for the description of another station ignoring case', async () => {
      await seed_station(HOTEL_ID, 'Bar')
      const station = await seed_station(HOTEL_ID, 'Restaurante')

      const res = await app.inject({
        method: 'PUT',
        url: `/stations/${station.id}`,
        cookies: { token },
        payload: {
          descricao: 'BAR',
          mapa_colunas: 20,
          mapa_linhas: 12,
          mesas: [],
        },
      })

      expect(res.statusCode).toBe(409)
    })

    it('returns 404 for an unknown id', async () => {
      const res = await app.inject({
        method: 'PUT',
        url: `/stations/${UNKNOWN_ID}`,
        cookies: { token },
        payload: {
          descricao: 'Bar',
          mapa_colunas: 20,
          mapa_linhas: 12,
          mesas: [],
        },
      })

      expect(res.statusCode).toBe(404)
    })

    it('returns 404 for a station of another hotel and changes nothing (CA09)', async () => {
      const station = await seed_station(HOTEL_ID, 'Restaurante A', [
        square('M1', 0),
      ])

      const res = await app.inject({
        method: 'PUT',
        url: `/stations/${station.id}`,
        cookies: { token: token_b },
        payload: {
          descricao: 'Invadida',
          mapa_colunas: 20,
          mapa_linhas: 12,
          mesas: [],
        },
      })

      expect(res.statusCode).toBe(404)
      const stored = await stationRepo.find_by_id(HOTEL_ID, station.id)
      expect(stored?.descricao).toBe('Restaurante A')
      expect(stored?.total_mesas).toBe(1)
    })

    it('returns 400 for a table id of another hotel and leaves it untouched (CA09)', async () => {
      const foreign = await seed_station(HOTEL_ID, 'Restaurante A', [
        square('M1', 0),
      ])
      const own = await seed_station(HOTEL_B_ID, 'Restaurante B')
      const foreign_table = foreign.mesas[0]

      const res = await app.inject({
        method: 'PUT',
        url: `/stations/${own.id}`,
        cookies: { token: token_b },
        payload: {
          descricao: 'Restaurante B',
          mapa_colunas: 20,
          mapa_linhas: 12,
          mesas: [{ ...square('Roubada', 6, 6), id: foreign_table.id }],
        },
      })

      expect(res.statusCode).toBe(400)
      const stored = await stationRepo.find_by_id(HOTEL_ID, foreign.id)
      expect(stored?.mesas).toEqual([foreign_table])
      expect(await stationRepo.count_tables(HOTEL_B_ID, own.id)).toBe(0)
    })
  })

  describe('PATCH /stations/:id/activate and /deactivate (CA07)', () => {
    it('deactivates and activates a station', async () => {
      const station = await seed_station(HOTEL_ID, 'Bar')

      const off = await app.inject({
        method: 'PATCH',
        url: `/stations/${station.id}/deactivate`,
        cookies: { token },
      })
      expect(off.statusCode).toBe(200)
      expect(off.json()).toMatchObject({ id: station.id, ativa: false })

      const on = await app.inject({
        method: 'PATCH',
        url: `/stations/${station.id}/activate`,
        cookies: { token },
      })
      expect(on.statusCode).toBe(200)
      expect(on.json()).toMatchObject({ id: station.id, ativa: true })
    })

    it.each([
      'activate',
      'deactivate',
    ])('returns 404 on %s for an unknown id', async action => {
      const res = await app.inject({
        method: 'PATCH',
        url: `/stations/${UNKNOWN_ID}/${action}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(404)
    })

    it('returns 404 on deactivate for a station of another hotel and keeps it active (CA09)', async () => {
      const station = await seed_station(HOTEL_ID, 'Bar A')

      const res = await app.inject({
        method: 'PATCH',
        url: `/stations/${station.id}/deactivate`,
        cookies: { token: token_b },
      })

      expect(res.statusCode).toBe(404)
      expect((await stationRepo.find_by_id(HOTEL_ID, station.id))?.ativa).toBe(
        true
      )
    })

    it('returns 404 on activate for a station of another hotel and keeps it inactive (CA09)', async () => {
      const station = await seed_station(HOTEL_ID, 'Bar A')
      await stationRepo.set_active(HOTEL_ID, station.id, false)

      const res = await app.inject({
        method: 'PATCH',
        url: `/stations/${station.id}/activate`,
        cookies: { token: token_b },
      })

      expect(res.statusCode).toBe(404)
      expect((await stationRepo.find_by_id(HOTEL_ID, station.id))?.ativa).toBe(
        false
      )
    })
  })

  describe('DELETE /stations/:id (CA08)', () => {
    it('deletes a station without tables with 204', async () => {
      const station = await seed_station(HOTEL_ID, 'Bar')

      const res = await app.inject({
        method: 'DELETE',
        url: `/stations/${station.id}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(204)
      expect(await stationRepo.find_by_id(HOTEL_ID, station.id)).toBeNull()
    })

    it('returns 409 with a message for a station with tables and keeps it', async () => {
      const station = await seed_station(HOTEL_ID, 'Restaurante', [
        square('M1', 0),
      ])

      const res = await app.inject({
        method: 'DELETE',
        url: `/stations/${station.id}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(409)
      expect(res.json().message).toMatch(/mesas/i)
      expect(res.json().message).toMatch(/desativ/i)
      expect(await stationRepo.find_by_id(HOTEL_ID, station.id)).not.toBeNull()
    })

    it('returns 404 for an unknown id', async () => {
      const res = await app.inject({
        method: 'DELETE',
        url: `/stations/${UNKNOWN_ID}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(404)
    })

    it('returns 404 for a station of another hotel and keeps it (CA09)', async () => {
      const station = await seed_station(HOTEL_ID, 'Bar A')

      const res = await app.inject({
        method: 'DELETE',
        url: `/stations/${station.id}`,
        cookies: { token: token_b },
      })

      expect(res.statusCode).toBe(404)
      expect(await stationRepo.find_by_id(HOTEL_ID, station.id)).not.toBeNull()
    })
  })
})
