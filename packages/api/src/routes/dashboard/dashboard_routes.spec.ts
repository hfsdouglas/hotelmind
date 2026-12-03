import fastifyCookie from '@fastify/cookie'
import { fastifyJwt } from '@fastify/jwt'
import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InMemoryDashboardRepository } from '@/core/repositories/dashboard/in-memory/in_memory_dashboard_repository'
import authPlugin from '@/plugins/auth_plugin'
import { dashboard_routes } from './dashboard_routes'

const HOTEL_A = 'hotel-dash-a'
const HOTEL_B = 'hotel-dash-b'
const TEST_SECRET = 'test-jwt-secret-dashboard'

let dashboard_repo: InMemoryDashboardRepository

vi.mock('@/lib/prisma', () => ({ db: {} }))

vi.mock(
  '@/core/repositories/dashboard/implementation/postgres_dashboard_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresDashboardRepository: vi.fn(function () {
      return dashboard_repo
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
  await app.register(dashboard_routes)
  await app.ready()

  return app
}

function make_token(app: FastifyInstance, hotel_id: string) {
  return app.jwt.sign(
    {
      sub: `user-${hotel_id}`,
      user: {
        hotelId: hotel_id,
        nomecompleto: 'Recepção Hotel',
        email: `recepcao@${hotel_id}.com`,
      },
    },
    { expiresIn: '1h' }
  )
}

function seed_hotel(hotel_id: string, prefix: string) {
  dashboard_repo.rooms.push(
    {
      quarto_id: `${prefix}-q1`,
      hotel_id,
      status: 'S',
      categoria_id: `${prefix}-cat`,
      categoria_nome: `Suíte ${prefix}`,
      categoria_ativa: true,
    },
    {
      quarto_id: `${prefix}-q2`,
      hotel_id,
      status: 'S',
      categoria_id: `${prefix}-cat`,
      categoria_nome: `Suíte ${prefix}`,
      categoria_ativa: true,
    }
  )
  dashboard_repo.reservations.push({
    reserva_id: `${prefix}-r1`,
    hotel_id,
    status: 'check_in',
    check_in: '2026-11-28',
    check_out: '2026-11-30',
    quarto_id: `${prefix}-q1`,
    regime_id: `${prefix}-regime`,
    regime_titulo: `Regime ${prefix}`,
    quantidade_adultos: 2,
    quantidade_criancas: 1,
    check_in_realizado_em: new Date('2026-11-28T15:00:00.000Z'),
    check_out_realizado_em: null,
  })
}

describe('Dashboard Routes - GET /dashboard/overview', () => {
  let app: FastifyInstance

  beforeEach(async () => {
    dashboard_repo = new InMemoryDashboardRepository()
    app = await build_app()
  })

  afterEach(async () => {
    vi.useRealTimers()
    await app.close()
  })

  function get_overview(query: string, token?: string) {
    return app.inject({
      method: 'GET',
      url: `/dashboard/overview${query}`,
      cookies: token ? { token } : undefined,
    })
  }

  it('retorna 200 com o shape completo do dashboard do hotel do token', async () => {
    seed_hotel(HOTEL_A, 'a')
    const token = make_token(app, HOTEL_A)

    const response = await get_overview('?date=2026-11-28', token)

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({
      date: '2026-11-28',
      check_ins: 1,
      check_outs: 0,
      confirmed_reservations: 0,
      total_guests: 3,
      total_children: 1,
      occupied_rooms: 1,
      available_rooms: 1,
      total_rooms: 2,
      occupancy_rate: 50,
      guests_by_meal_plan: [
        { meal_plan_id: 'a-regime', title: 'Regime a', quantity: 3 },
      ],
      rooms_by_category: [
        { category_id: 'a-cat', name: 'Suíte a', quantity: 1 },
      ],
    })
  })

  it('usa a data de hoje em America/Sao_Paulo quando date não é enviada', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-29T02:30:00.000Z'))
    const token = make_token(app, HOTEL_A)

    const response = await get_overview('', token)

    expect(response.statusCode).toBe(200)
    expect(response.json().date).toBe('2026-11-28')
  })

  it.each([
    '2026-13-40',
    'abc',
    '28/11/2026',
  ])('retorna 400 para date inválida (%s)', async date => {
    const token = make_token(app, HOTEL_A)

    const response = await get_overview(`?date=${date}`, token)

    expect(response.statusCode).toBe(400)
  })

  it('retorna 400 quando hotel_id é enviado na query', async () => {
    seed_hotel(HOTEL_B, 'b')
    const token = make_token(app, HOTEL_A)

    const response = await get_overview(
      `?date=2026-11-28&hotel_id=${HOTEL_B}`,
      token
    )

    expect(response.statusCode).toBe(400)
  })

  it('retorna 401 sem token', async () => {
    const response = await get_overview('?date=2026-11-28')

    expect(response.statusCode).toBe(401)
  })

  it('não mistura dados do hotel B no dashboard do hotel A (isolamento)', async () => {
    seed_hotel(HOTEL_A, 'a')
    seed_hotel(HOTEL_B, 'b')
    const token = make_token(app, HOTEL_A)

    const response = await get_overview('?date=2026-11-28', token)

    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({
      check_ins: 1,
      total_guests: 3,
      occupied_rooms: 1,
      total_rooms: 2,
      guests_by_meal_plan: [
        { meal_plan_id: 'a-regime', title: 'Regime a', quantity: 3 },
      ],
      rooms_by_category: [
        { category_id: 'a-cat', name: 'Suíte a', quantity: 1 },
      ],
    })
  })

  it('devolve zeros ao hotel A quando só o hotel B tem check-in realizado na data', async () => {
    seed_hotel(HOTEL_B, 'b')
    const token = make_token(app, HOTEL_A)

    const response = await get_overview('?date=2026-11-28', token)

    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({
      check_ins: 0,
      total_guests: 0,
      total_rooms: 0,
      rooms_by_category: [],
    })
  })
})
