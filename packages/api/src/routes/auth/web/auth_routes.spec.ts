import fastifyCookie from '@fastify/cookie'
import { fastifyJwt } from '@fastify/jwt'
import bcrypt from 'bcryptjs'
import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Hotel } from '@/core/entities/hotel'
import { User } from '@/core/entities/user'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { InMemoryHotelRepository } from '@/core/repositories/hotels/in-memory/in_memory_hotel_repository'
import { InMemoryUserRepository } from '@/core/repositories/users/in-memory/in_memory_user_repository'
import authPlugin from '@/plugins/auth_plugin'
import { auth_routes } from '@/routes/auth/web/auth_routes'

const HOTEL_ID = 'hotel-001'
const USER_ID = 'user-001'
const PLAIN_PASSWORD = 'senha123'
const TEST_SECRET = 'test-jwt-secret'

let userRepo: InMemoryUserRepository
let hotelRepo: InMemoryHotelRepository
let groupRepo: InMemoryGroupRepository

vi.mock('@/lib/prisma', () => ({ db: {} }))

vi.mock('@/core/repositories', () => ({
  // biome-ignore lint/complexity/useArrowFunction: constructor function
  UserRepository: vi.fn().mockImplementation(function () {
    return userRepo
  }),
  // biome-ignore lint/complexity/useArrowFunction: constructor function
  HotelRepository: vi.fn().mockImplementation(function () {
    return hotelRepo
  }),
  // biome-ignore lint/complexity/useArrowFunction: constructor function
  GroupRepository: vi.fn().mockImplementation(function () {
    return groupRepo
  }),
}))

vi.mock(
  '@/core/repositories/routes/implementation/postgres_route_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function
    PostgresRouteRepository: vi.fn().mockImplementation(function () {
      return {
        findByHotel: async () => [],
        findByUsuario: async () => [],
      }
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
  await app.register(auth_routes)
  await app.ready()

  return app
}

describe('auth_routes', () => {
  let app: FastifyInstance

  beforeEach(async () => {
    userRepo = new InMemoryUserRepository()
    hotelRepo = new InMemoryHotelRepository()
    groupRepo = new InMemoryGroupRepository()
    const hashed = await bcrypt.hash(PLAIN_PASSWORD, 10)

    hotelRepo.seed(
      new Hotel({
        id: HOTEL_ID,
        nome_hotel: 'HotelMind',
        nome_fantasia: 'HotelMind',
        razao_social: 'HotelMind Ltda',
        cnpj: '00000000000000',
        email_comercial: 'contato@hotelmind.com.br',
        telefone_comercial: '11999999999',
      })
    )

    userRepo.seed(
      new User({
        id: USER_ID,
        hotel_id: HOTEL_ID,
        nome_completo: 'Admin HotelMind',
        email: 'admin@hotelmind.com.br',
        senha: hashed,
        nascimento: new Date('1990-01-01'),
        genero: 'Masculino',
        celular: '11999999999',
        cpf: '00000000000',
      })
    )

    app = await build_app()
  })

  describe('POST /auth/login', () => {
    it('returns 200 with user, hotel and rotas on valid credentials', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'admin@hotelmind.com.br', password: PLAIN_PASSWORD },
      })

      expect(response.statusCode).toBe(200)
      const body = response.json()
      expect(body.user.id).toBe(USER_ID)
      expect(body.hotel.id).toBe(HOTEL_ID)
      expect(body.message).toBe('Seja bem-vindo, Admin!')
      expect(Array.isArray(body.rotas)).toBe(true)
      expect(response.cookies.some(c => c.name === 'token')).toBe(true)
    })

    it('returns the role (funcao) from the user groups, null without groups', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'admin@hotelmind.com.br', password: PLAIN_PASSWORD },
      })

      expect(response.json().user.funcao).toBeNull()

      const grupo = await groupRepo.create({
        hotel_id: HOTEL_ID,
        grupo: 'Recepção',
      })
      await userRepo.update(USER_ID, HOTEL_ID, { grupos_ids: grupo.id })
      const with_group = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'admin@hotelmind.com.br', password: PLAIN_PASSWORD },
      })

      expect(with_group.json().user.funcao).toBe('Recepção')
    })

    it('returns 401 on wrong password', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'admin@hotelmind.com.br', password: 'wrongpassword' },
      })

      expect(response.statusCode).toBe(401)
      expect(response.json().message).toBe('Credenciais inválidas')
    })

    it('returns 401 when email is unknown', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'ghost@example.com', password: PLAIN_PASSWORD },
      })

      expect(response.statusCode).toBe(401)
    })
  })

  describe('GET /auth/me', () => {
    it('returns 200 with user, hotel and rotas when authenticated', async () => {
      const token = app.jwt.sign(
        {
          sub: USER_ID,
          user: {
            hotelId: HOTEL_ID,
            nomecompleto: 'Admin HotelMind',
            email: 'admin@hotelmind.com.br',
          },
        },
        { expiresIn: '1h' }
      )

      const response = await app.inject({
        method: 'GET',
        url: '/auth/me',
        cookies: { token },
      })

      expect(response.statusCode).toBe(200)
      const body = response.json()
      expect(body.user.id).toBe(USER_ID)
      expect(body.hotel.id).toBe(HOTEL_ID)
      expect(Array.isArray(body.rotas)).toBe(true)
    })

    it('returns the role (funcao) of the user', async () => {
      const grupo = await groupRepo.create({
        hotel_id: HOTEL_ID,
        grupo: 'Gerência',
      })
      await userRepo.update(USER_ID, HOTEL_ID, { grupos_ids: grupo.id })
      const token = app.jwt.sign(
        {
          sub: USER_ID,
          user: {
            hotelId: HOTEL_ID,
            nomecompleto: 'Admin HotelMind',
            email: 'admin@hotelmind.com.br',
          },
        },
        { expiresIn: '1h' }
      )

      const response = await app.inject({
        method: 'GET',
        url: '/auth/me',
        cookies: { token },
      })

      expect(response.json().user.funcao).toBe('Gerência')
    })

    it('returns 401 without a cookie', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/auth/me',
      })

      expect(response.statusCode).toBe(401)
    })

    it('includes suporte when the JWT carries the claim', async () => {
      const token = app.jwt.sign(
        {
          sub: USER_ID,
          user: {
            hotelId: HOTEL_ID,
            nomecompleto: 'Admin HotelMind',
            email: 'admin@hotelmind.com.br',
          },
          suporte: {
            administratorId: 'admin-001',
            administratorNome: 'Super Admin',
          },
        },
        { expiresIn: '1h' }
      )

      const response = await app.inject({
        method: 'GET',
        url: '/auth/me',
        cookies: { token },
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().suporte).toEqual({
        administrador_nome: 'Super Admin',
      })
    })

    it('omits suporte when the JWT does not carry the claim', async () => {
      const token = app.jwt.sign(
        {
          sub: USER_ID,
          user: {
            hotelId: HOTEL_ID,
            nomecompleto: 'Admin HotelMind',
            email: 'admin@hotelmind.com.br',
          },
        },
        { expiresIn: '1h' }
      )

      const response = await app.inject({
        method: 'GET',
        url: '/auth/me',
        cookies: { token },
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().suporte).toBeUndefined()
    })
  })

  describe('POST /auth/logout', () => {
    it('returns 200 and clears the cookie when authenticated', async () => {
      const token = app.jwt.sign(
        {
          sub: USER_ID,
          user: {
            hotelId: HOTEL_ID,
            nomecompleto: 'Admin HotelMind',
            email: 'admin@hotelmind.com.br',
          },
        },
        { expiresIn: '1h' }
      )

      const response = await app.inject({
        method: 'POST',
        url: '/auth/logout',
        cookies: { token },
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().message).toBe('Logout realizado com sucesso.')
      const cleared = response.cookies.find(c => c.name === 'token')
      expect(cleared?.maxAge).toBe(0)
    })

    it('returns 401 without a cookie', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/logout',
      })

      expect(response.statusCode).toBe(401)
    })
  })
})
