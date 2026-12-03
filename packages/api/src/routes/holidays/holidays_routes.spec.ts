import fastifyCookie from '@fastify/cookie'
import { fastifyJwt } from '@fastify/jwt'
import type { Holiday } from '@hotelmind/contracts'
import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetch_holidays } from '@/http/brasil_api/fetch_holidays'
import { FakeHolidaysFetcher } from '@/http/brasil_api/in-memory/fake_holidays_fetcher'
import { BrasilApiError, type BrasilApiProvider } from '@/lib/brasil_api'
import adminAuthPlugin from '@/plugins/admin_auth_plugin'
import authPlugin from '@/plugins/auth_plugin'
import { setRateLimit } from '@/plugins/rate_limit_plugin'
import { holidays_routes } from './holidays_routes'

const HOTEL_A = '0b9a3f0e-5a7e-4c1e-9d4a-6f1f3f9b2a11'
const HOTEL_B = '7c2d1e4f-8b3a-4f6d-a1c2-9e8f7d6c5b44'
const TEST_SECRET = 'test-jwt-secret-holidays'

const UNAVAILABLE_MESSAGE =
  'Serviço de consulta de feriados indisponível no momento.'

const HOLIDAYS_2026: Holiday[] = [
  { date: '2026-12-25', name: 'Natal', type: 'national' },
  { date: '2026-01-01', name: 'Confraternização Universal', type: 'national' },
  { date: '2026-04-21', name: 'Tiradentes', type: 'national' },
]

const SORTED_2026: Holiday[] = [
  { date: '2026-01-01', name: 'Confraternização Universal', type: 'national' },
  { date: '2026-04-21', name: 'Tiradentes', type: 'national' },
  { date: '2026-12-25', name: 'Natal', type: 'national' },
]

const { prisma_access } = vi.hoisted(() => ({
  prisma_access: [] as string[],
}))

/** Any property read on the Prisma client means the route touched hotel data. */
vi.mock('@/lib/prisma', () => ({
  db: new Proxy(
    {},
    {
      get(_target, key) {
        prisma_access.push(String(key))
        return undefined
      },
    }
  ),
}))

let fetcher: FakeHolidaysFetcher

vi.mock('@/http/brasil_api/fetch_holidays', () => ({
  fetch_holidays: vi.fn((year: number) => fetcher.fetch(year)),
}))

/** Routes the mocked `fetch_holidays` through the real fetch with a fake provider. */
async function use_real_fetch_with(get: BrasilApiProvider['get']) {
  const actual = await vi.importActual<
    typeof import('@/http/brasil_api/fetch_holidays')
  >('@/http/brasil_api/fetch_holidays')
  const provider = { get } as unknown as BrasilApiProvider
  vi.mocked(fetch_holidays).mockImplementation((year: number) =>
    actual.fetch_holidays(year, provider)
  )
}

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
  await app.register(adminAuthPlugin)
  setRateLimit(app)
  await app.register(holidays_routes)
  await app.ready()

  return app
}

function make_token(app: FastifyInstance, hotel_id: string) {
  return app.jwt.sign(
    {
      sub: `user-${hotel_id}`,
      user: {
        hotelId: hotel_id,
        nomecompleto: 'Recepção',
        email: 'recepcao@hotel.com',
      },
    },
    { expiresIn: '1h' }
  )
}

function make_admin_token(app: FastifyInstance) {
  return app.jwt.sign(
    {
      sub: 'admin-001',
      role: 'admin',
      admin: { nomecompleto: 'Super Admin', email: 'super@test.com' },
    },
    { expiresIn: '1h' }
  )
}

describe('holidays_routes - GET /holidays/:year', () => {
  let app: FastifyInstance
  let token_a: string

  beforeEach(async () => {
    prisma_access.length = 0
    fetcher = new FakeHolidaysFetcher()
    fetcher.set_result(2026, HOLIDAYS_2026)
    vi.mocked(fetch_holidays).mockImplementation((year: number) =>
      fetcher.fetch(year)
    )
    app = await build_app()
    token_a = make_token(app, HOTEL_A)
  })

  async function get_holidays(
    year: string | number,
    cookies: Record<string, string> | null = { token: token_a }
  ) {
    return app.inject({
      method: 'GET',
      url: `/holidays/${year}`,
      ...(cookies ? { cookies } : {}),
    })
  }

  describe('auth (CA03)', () => {
    it('returns 401 without cookie and fetches nothing', async () => {
      const res = await get_holidays(2026, null)

      expect(res.statusCode).toBe(401)
      expect(fetcher.calls).toHaveLength(0)
    })

    it('returns 401 with only the admin_token cookie', async () => {
      const res = await get_holidays(2026, {
        admin_token: make_admin_token(app),
      })

      expect(res.statusCode).toBe(401)
      expect(fetcher.calls).toHaveLength(0)
    })
  })

  describe('success (CA01)', () => {
    it('returns 200 with { data } ordered by date', async () => {
      const res = await get_holidays(2026)

      expect(res.statusCode).toBe(200)
      expect(res.json()).toStrictEqual({ data: SORTED_2026 })
      expect(fetcher.calls).toEqual([2026])
    })

    it('exposes only date, name and type for each holiday (no fullName)', async () => {
      fetcher.set_result(2026, [
        {
          date: '2026-12-25',
          name: 'Natal',
          type: 'national',
          fullName: 'Natal de Jesus Cristo',
        } as Holiday,
      ])

      const res = await get_holidays(2026)

      expect(res.statusCode).toBe(200)
      expect(Object.keys(res.json().data[0]).sort()).toEqual([
        'date',
        'name',
        'type',
      ])
      expect(res.body).not.toContain('fullName')
      expect(res.body).not.toContain('Natal de Jesus Cristo')
    })
  })

  describe('validation (CA02)', () => {
    it.each([
      1899, 2200,
    ])('returns 400 "Ano inválido." for %i and fetches nothing', async year => {
      const res = await get_holidays(year)

      expect(res.statusCode).toBe(400)
      expect(res.json()).toEqual({ message: 'Ano inválido.' })
      expect(fetcher.calls).toHaveLength(0)
    })

    it('returns 400 { message } for a non-numeric year and fetches nothing', async () => {
      const res = await get_holidays('abc')

      expect(res.statusCode).toBe(400)
      expect(res.json()).toHaveProperty('message')
      expect(fetcher.calls).toHaveLength(0)
    })
  })

  describe('upstream failures (CA04)', () => {
    it('returns 503 with the unavailable message, never 500', async () => {
      fetcher.set_unavailable()

      const res = await get_holidays(2026)

      expect(res.statusCode).toBe(503)
      expect(res.json()).toEqual({ message: UNAVAILABLE_MESSAGE })
    })

    it('returns 400 "Ano inválido." when the fetch does not support the year (null)', async () => {
      const res = await get_holidays(2030)

      expect(res.statusCode).toBe(400)
      expect(res.json()).toEqual({ message: 'Ano inválido.' })
    })

    it.each([
      ['BrasilAPI 404', new BrasilApiError('status', 404), 400],
      ['BrasilAPI 400', new BrasilApiError('status', 400), 400],
      ['BrasilAPI 500', new BrasilApiError('status', 500), 503],
      ['BrasilAPI 503', new BrasilApiError('status', 503), 503],
      ['timeout', new BrasilApiError('timeout'), 503],
      ['network error', new BrasilApiError('network'), 503],
    ])('maps %s to %i through the real fetch', async (_label, error, status) => {
      await use_real_fetch_with(vi.fn().mockRejectedValue(error))

      const res = await get_holidays(2026)

      expect(res.statusCode).toBe(status)
      expect(res.json()).toHaveProperty('message')
    })
  })

  describe('BrasilAPI mapping through the real fetch', () => {
    it('calls GET /feriados/v1/{year} and maps the payload', async () => {
      const get = vi.fn().mockResolvedValue([
        {
          date: '2026-12-25',
          name: 'Natal',
          type: 'national',
          fullName: 'Natal de Jesus Cristo',
        },
        {
          date: '2026-01-01',
          name: 'Confraternização Universal',
          type: 'national',
        },
      ])
      await use_real_fetch_with(get)

      const res = await get_holidays(2026)

      expect(get).toHaveBeenCalledWith('/feriados/v1/2026', expect.anything())
      expect(res.statusCode).toBe(200)
      expect(res.json()).toStrictEqual({
        data: [
          {
            date: '2026-01-01',
            name: 'Confraternização Universal',
            type: 'national',
          },
          { date: '2026-12-25', name: 'Natal', type: 'national' },
        ],
      })
    })
  })

  describe('cache (CA05)', () => {
    it('fetches a year only once for two consecutive requests', async () => {
      const first = await get_holidays(2026)
      const second = await get_holidays(2026)

      expect(first.statusCode).toBe(200)
      expect(second.statusCode).toBe(200)
      expect(second.body).toBe(first.body)
      expect(fetcher.calls).toEqual([2026])
    })

    it('caches each year separately', async () => {
      fetcher.set_result(2027, [])

      await get_holidays(2026)
      await get_holidays(2027)
      await get_holidays(2026)
      await get_holidays(2027)

      expect(fetcher.calls).toEqual([2026, 2027])
    })

    it('does not cache a failure and fetches again on the next request', async () => {
      fetcher.set_unavailable()
      const failed = await get_holidays(2026)
      fetcher.set_unavailable(false)

      const retried = await get_holidays(2026)

      expect(failed.statusCode).toBe(503)
      expect(retried.statusCode).toBe(200)
      expect(retried.json()).toStrictEqual({ data: SORTED_2026 })
      expect(fetcher.calls).toEqual([2026, 2026])
    })
  })

  describe('tenancy (CA06)', () => {
    it('answers users of two different hotels with the identical body', async () => {
      const token_b = make_token(app, HOTEL_B)

      const res_a = await get_holidays(2026, { token: token_a })
      const res_b = await get_holidays(2026, { token: token_b })

      expect(res_a.statusCode).toBe(200)
      expect(res_b.statusCode).toBe(200)
      expect(res_b.body).toBe(res_a.body)
    })

    it('never reads the database and never returns hotel data', async () => {
      const res = await get_holidays(2026)

      expect(res.statusCode).toBe(200)
      expect(prisma_access).toEqual([])
      expect(res.body).not.toContain('hotel_id')
      expect(res.body).not.toContain(HOTEL_A)
    })

    it('ignores a hotel_id sent in the query string', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/holidays/2026?hotel_id=${HOTEL_B}`,
        cookies: { token: token_a },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json()).toStrictEqual({ data: SORTED_2026 })
      expect(res.body).not.toContain(HOTEL_B)
    })
  })

  it('limits each client to 60 requests per minute (RNF03)', async () => {
    for (let i = 0; i < 60; i++) {
      const ok = await get_holidays(2026)
      expect(ok.statusCode).toBe(200)
    }
    const limited = await get_holidays(2026)

    expect(limited.statusCode).toBe(429)
  })
})
