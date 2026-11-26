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

describe('auth_routes - política e autorização de desconto (spec 042)', () => {
  const MASTER_ID = 'master-001'
  const MASTER_PASSWORD = 'senha-do-master'
  let app: FastifyInstance
  let hash: string

  function make_user(
    id: string,
    hotel_id: string,
    grupos_ids: string | null,
    password = hash
  ) {
    return new User({
      id,
      hotel_id,
      nome_completo: `Usuário ${id}`,
      email: `${id}@hotelmind.com.br`,
      senha: password,
      nascimento: new Date('1990-01-01'),
      genero: 'Masculino',
      celular: '11999999999',
      cpf: '00000000000',
      grupos_ids,
    })
  }

  function token_de(user_id: string, hotelId = HOTEL_ID) {
    return app.jwt.sign(
      {
        sub: user_id,
        user: {
          hotelId,
          nomecompleto: 'Teste',
          email: `${user_id}@hotelmind.com.br`,
        },
      },
      { expiresIn: '1h' }
    )
  }

  beforeEach(async () => {
    userRepo = new InMemoryUserRepository()
    hotelRepo = new InMemoryHotelRepository()
    groupRepo = new InMemoryGroupRepository()
    hash = await bcrypt.hash(MASTER_PASSWORD, 4)

    for (const id of [HOTEL_ID, 'hotel-002']) {
      hotelRepo.seed(
        new Hotel({
          id,
          nome_hotel: 'HotelMind',
          nome_fantasia: 'HotelMind',
          razao_social: 'HotelMind Ltda',
          cnpj: '00000000000000',
          email_comercial: 'contato@hotelmind.com.br',
          telefone_comercial: '11999999999',
        })
      )
    }

    const group_master = await groupRepo.create({
      hotel_id: HOTEL_ID,
      grupo: 'Gerência',
      master: 'S',
    })
    userRepo.seed(make_user(MASTER_ID, HOTEL_ID, group_master.id))
    userRepo.seed(make_user('comum-001', HOTEL_ID, null))

    app = await build_app()
  })

  describe('POST /auth/discount-authorizations', () => {
    function authorize(payload: unknown, cookie = token_de('comum-001')) {
      return app.inject({
        method: 'POST',
        url: '/auth/discount-authorizations',
        cookies: { token: cookie },
        payload: payload as Record<string, unknown>,
      })
    }

    it('returns 200 with token and expires_at for the correct master password', async () => {
      const res = await authorize({
        master_user_id: MASTER_ID,
        password: MASTER_PASSWORD,
      })

      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body.token).toEqual(expect.any(String))
      expect(new Date(body.expires_at).getTime()).toBeGreaterThan(Date.now())
      expect(JSON.stringify(body)).not.toContain(MASTER_PASSWORD)
    })

    it('issues a token bound to the JWT hotel, the requester and the master', async () => {
      const res = await authorize({
        master_user_id: MASTER_ID,
        password: MASTER_PASSWORD,
      })

      const claims = app.jwt.verify<Record<string, unknown>>(res.json().token)
      expect(claims).toMatchObject({
        hotel_id: HOTEL_ID,
        requester_id: 'comum-001',
        master_id: MASTER_ID,
      })
    })

    it('returns 401 without authentication', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/auth/discount-authorizations',
        payload: { master_user_id: MASTER_ID, password: MASTER_PASSWORD },
      })

      expect(res.statusCode).toBe(401)
    })

    it('returns 401 on wrong password', async () => {
      const res = await authorize({
        master_user_id: MASTER_ID,
        password: 'errada',
      })

      expect(res.statusCode).toBe(401)
      expect(res.json().token).toBeUndefined()
    })

    it('returns 404 when the chosen user is not a master', async () => {
      const control = await authorize({
        master_user_id: MASTER_ID,
        password: MASTER_PASSWORD,
      })
      expect(control.statusCode).toBe(200)

      const res = await authorize({
        master_user_id: 'comum-001',
        password: MASTER_PASSWORD,
      })

      expect(res.statusCode).toBe(404)
    })

    it('returns 404 for a master of another hotel (tenant isolation)', async () => {
      const group_b = await groupRepo.create({
        hotel_id: 'hotel-002',
        grupo: 'Gerência B',
        master: 'S',
      })
      userRepo.seed(make_user('master-b', 'hotel-002', group_b.id))
      const control = await authorize({
        master_user_id: MASTER_ID,
        password: MASTER_PASSWORD,
      })
      expect(control.statusCode).toBe(200)

      const res = await authorize({
        master_user_id: 'master-b',
        password: MASTER_PASSWORD,
      })

      expect(res.statusCode).toBe(404)
    })

    it.each([
      ['missing senha', { master_user_id: MASTER_ID }],
      ['missing master_user_id', { password: MASTER_PASSWORD }],
      ['empty senha', { master_user_id: MASTER_ID, password: '' }],
    ])('returns 400 for %s', async (_label, payload) => {
      const res = await authorize(payload)

      expect(res.statusCode).toBe(400)
    })

    it('returns 429 after 5 failed attempts for the same master', async () => {
      for (let i = 0; i < 5; i++) {
        const failed_response = await authorize({
          master_user_id: MASTER_ID,
          password: 'errada',
        })
        expect(failed_response.statusCode).toBe(401)
      }

      const res = await authorize({
        master_user_id: MASTER_ID,
        password: MASTER_PASSWORD,
      })

      expect(res.statusCode).toBe(429)
    })
  })

  describe('policy in login and session', () => {
    async function login_as(user_id: string) {
      return app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: `${user_id}@hotelmind.com.br`,
          password: MASTER_PASSWORD,
        },
      })
    }

    it('login returns the policy of a user without groups (limit 0)', async () => {
      const res = await login_as('comum-001')

      expect(res.statusCode).toBe(200)
      expect(res.json().user).toMatchObject({
        master: false,
        unlimited_discount: false,
        discount_limit: 0,
      })
    })

    it('login returns master and unlimited for a master group member', async () => {
      const res = await login_as(MASTER_ID)

      expect(res.json().user).toMatchObject({
        master: true,
        unlimited_discount: true,
      })
    })

    it('login returns the group limit for a limited user', async () => {
      const grupo = await groupRepo.create({
        hotel_id: HOTEL_ID,
        grupo: 'Recepção',
        discount_limit: 10,
      })
      userRepo.seed(make_user('limitado-001', HOTEL_ID, grupo.id))

      const res = await login_as('limitado-001')

      expect(res.json().user).toMatchObject({
        master: false,
        unlimited_discount: false,
        discount_limit: 10,
      })
    })

    it('GET /auth/me returns the policy with unlimited permission', async () => {
      const grupo = await groupRepo.create({
        hotel_id: HOTEL_ID,
        grupo: 'Comercial',
        unlimited_discount_allowed: true,
      })
      userRepo.seed(make_user('ilimitado-001', HOTEL_ID, grupo.id))

      const res = await app.inject({
        method: 'GET',
        url: '/auth/me',
        cookies: { token: token_de('ilimitado-001') },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().user).toMatchObject({
        master: false,
        unlimited_discount: true,
      })
    })

    it('does not apply the policy of a group from another hotel', async () => {
      const group_b = await groupRepo.create({
        hotel_id: 'hotel-002',
        grupo: 'Master B',
        master: 'S',
        unlimited_discount_allowed: true,
      })
      userRepo.seed(make_user('vazado-001', HOTEL_ID, group_b.id))

      const res = await login_as('vazado-001')

      expect(res.json().user).toMatchObject({
        master: false,
        unlimited_discount: false,
        discount_limit: 0,
      })
    })
  })
})
