import fastifyCookie from '@fastify/cookie'
import { fastifyJwt } from '@fastify/jwt'
import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { User } from '@/core/entities/user'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { InMemoryUserRepository } from '@/core/repositories/users/in-memory/in_memory_user_repository'
import authPlugin from '@/plugins/auth_plugin'
import { users_routes } from '@/routes/users/users_routes'

const HOTEL_ID = 'hotel-001'
const USER_ID = 'user-001'
const TEST_SECRET = 'test-jwt-secret'

let userRepo: InMemoryUserRepository
let groupRepo: InMemoryGroupRepository

vi.mock('@/lib/prisma', () => ({ db: {} }))

vi.mock(
  '@/core/repositories/groups/implementation/postgres_group_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function
    PostgresGroupRepository: vi.fn().mockImplementation(function () {
      return groupRepo
    }),
  })
)

vi.mock(
  '@/core/repositories/users/implementation/postgres_user_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function
    PostgresUserRepository: vi.fn().mockImplementation(function () {
      return userRepo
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
  await app.register(users_routes)
  await app.ready()
  return app
}

function make_token(app: FastifyInstance) {
  return app.jwt.sign(
    {
      sub: USER_ID,
      user: { hotelId: HOTEL_ID, nomecompleto: 'Test', email: 't@t.com' },
    },
    { expiresIn: '1h' }
  )
}

const BASE_PAYLOAD = {
  nome_completo: 'João Silva',
  email: 'joao@test.com',
  senha: 'senha12345',
  nascimento: '1990-01-01',
  genero: 'Masculino',
  celular: '11999999999',
  cpf: '12345678901',
}

describe('users_routes', () => {
  let app: FastifyInstance
  let token: string

  beforeEach(async () => {
    userRepo = new InMemoryUserRepository()
    app = await build_app()
    token = make_token(app)
  })

  describe('GET /usuarios', () => {
    it('returns 200 with paginated empty list', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/usuarios',
        cookies: { token },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().data).toEqual([])
      expect(res.json().meta.total).toBe(0)
    })

    it('returns 401 without auth', async () => {
      const res = await app.inject({ method: 'GET', url: '/usuarios' })
      expect(res.statusCode).toBe(401)
    })
  })

  describe('POST /usuarios', () => {
    it('creates a user and returns 201', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/usuarios',
        cookies: { token },
        payload: BASE_PAYLOAD,
      })
      expect(res.statusCode).toBe(201)
      expect(res.json().email).toBe('joao@test.com')
      expect(res.json().hotel_id).toBe(HOTEL_ID)
    })

    it('returns 401 without auth', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/usuarios',
        payload: BASE_PAYLOAD,
      })
      expect(res.statusCode).toBe(401)
    })
  })

  describe('GET /usuarios/:id', () => {
    it('returns 404 for unknown user', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/usuarios/non-existent',
        cookies: { token },
      })
      expect(res.statusCode).toBe(404)
    })

    it('returns the user when found', async () => {
      const user = await userRepo.create({
        ...BASE_PAYLOAD,
        hotel_id: HOTEL_ID,
        nascimento: new Date('1990-01-01'),
      })
      const res = await app.inject({
        method: 'GET',
        url: `/usuarios/${user.id}`,
        cookies: { token },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().id).toBe(user.id)
    })
  })

  describe('PUT /usuarios/:id', () => {
    it('returns 404 for unknown user', async () => {
      const res = await app.inject({
        method: 'PUT',
        url: '/usuarios/non-existent',
        cookies: { token },
        payload: { nome_completo: 'Novo Nome' },
      })
      expect(res.statusCode).toBe(404)
    })

    it('updates the user and returns 200', async () => {
      const user = await userRepo.create({
        ...BASE_PAYLOAD,
        hotel_id: HOTEL_ID,
        nascimento: new Date('1990-01-01'),
      })
      const res = await app.inject({
        method: 'PUT',
        url: `/usuarios/${user.id}`,
        cookies: { token },
        payload: { nome_completo: 'Nome Atualizado' },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().nome_completo).toBe('Nome Atualizado')
    })
  })

  describe('avatar is never exposed by user endpoints (FR-018)', () => {
    function seed_user_with_avatar(): User {
      const user = new User({
        id: 'user-avatar',
        hotel_id: HOTEL_ID,
        nome_completo: 'Com Avatar',
        email: 'avatar@test.com',
        senha: 'hashed',
        nascimento: new Date('1990-01-01'),
        genero: 'Masculino',
        celular: '11988887777',
        cpf: '98765432100',
        avatar: 'data:image/png;base64,AAAA',
      })
      userRepo.seed(user)
      return user
    }

    it('GET /usuarios items do not carry avatar', async () => {
      seed_user_with_avatar()
      const res = await app.inject({
        method: 'GET',
        url: '/usuarios',
        cookies: { token },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().data).toHaveLength(1)
      expect(res.json().data[0]).not.toHaveProperty('avatar')
    })

    it('GET /usuarios/:id does not carry avatar', async () => {
      const user = seed_user_with_avatar()
      const res = await app.inject({
        method: 'GET',
        url: `/usuarios/${user.id}`,
        cookies: { token },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json()).not.toHaveProperty('avatar')
    })
  })
})

describe('users_routes - GET /usuarios/masters (spec 042)', () => {
  let app: FastifyInstance
  let token: string

  function seed_user(
    id: string,
    hotel_id: string,
    nome: string,
    grupos_ids: string | null
  ) {
    userRepo.seed(
      new User({
        id,
        hotel_id,
        nome_completo: nome,
        email: `${id}@teste.com`,
        senha: 'hash-secreto',
        nascimento: new Date('1990-01-01'),
        genero: 'Masculino',
        celular: '11999999999',
        cpf: '00000000000',
        grupos_ids,
      })
    )
  }

  beforeEach(async () => {
    userRepo = new InMemoryUserRepository()
    groupRepo = new InMemoryGroupRepository()
    app = await build_app()
    token = make_token(app)
  })

  it('returns 401 without auth', async () => {
    const res = await app.inject({ method: 'GET', url: '/usuarios/masters' })
    expect(res.statusCode).toBe(401)
  })

  it('returns an empty list when the hotel has no masters', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/usuarios/masters',
      cookies: { token },
    })
    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ data: [] })
  })

  it('returns only masters of the JWT hotel with id and nome_completo', async () => {
    const master_a = await groupRepo.create({
      hotel_id: HOTEL_ID,
      grupo: 'Gerência',
      master: 'S',
    })
    const common_a = await groupRepo.create({
      hotel_id: HOTEL_ID,
      grupo: 'Recepção',
    })
    const master_b = await groupRepo.create({
      hotel_id: 'hotel-002',
      grupo: 'Gerência B',
      master: 'S',
    })
    seed_user('m-a', HOTEL_ID, 'Maria Master', master_a.id)
    seed_user('c-a', HOTEL_ID, 'Carlos Comum', common_a.id)
    seed_user('m-b', 'hotel-002', 'Mario do Outro Hotel', master_b.id)

    const res = await app.inject({
      method: 'GET',
      url: '/usuarios/masters',
      cookies: { token },
    })

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({
      data: [{ id: 'm-a', nome_completo: 'Maria Master' }],
    })
    expect(res.body).not.toContain('hash-secreto')
    expect(res.body).not.toContain('Mario do Outro Hotel')
  })
})
