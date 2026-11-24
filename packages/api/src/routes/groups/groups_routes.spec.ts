import fastifyCookie from '@fastify/cookie'
import { fastifyJwt } from '@fastify/jwt'
import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import authPlugin from '@/plugins/auth_plugin'
import { groups_routes } from '@/routes/groups/groups_routes'

const HOTEL_ID = 'hotel-001'
const HOTEL_B_ID = 'hotel-002'
const USER_ID = 'user-001'
const TEST_SECRET = 'test-jwt-secret'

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
  await app.register(groups_routes)
  await app.ready()

  return app
}

function make_token(app: FastifyInstance) {
  return app.jwt.sign(
    {
      sub: USER_ID,
      user: { hotelId: HOTEL_ID, nomecompleto: 'Admin', email: 'a@b.com' },
    },
    { expiresIn: '1h' }
  )
}

describe('groups_routes', () => {
  let app: FastifyInstance
  let token: string

  beforeEach(async () => {
    groupRepo = new InMemoryGroupRepository()
    app = await build_app()
    token = make_token(app)
  })

  describe('GET /grupos', () => {
    it('returns 200 with paginated empty list', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/grupos',
        cookies: { token },
      })
      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body.data).toEqual([])
      expect(body.meta.total).toBe(0)
    })

    it('returns 401 without auth', async () => {
      const res = await app.inject({ method: 'GET', url: '/grupos' })
      expect(res.statusCode).toBe(401)
    })

    it('includes master on each item and lists only own hotel groups', async () => {
      await groupRepo.create({ hotel_id: HOTEL_ID, grupo: 'A1', master: 'S' })
      await groupRepo.create({ hotel_id: HOTEL_ID, grupo: 'A2' })
      await groupRepo.create({ hotel_id: HOTEL_B_ID, grupo: 'B1', master: 'S' })
      const res = await app.inject({
        method: 'GET',
        url: '/grupos',
        cookies: { token },
      })
      expect(res.statusCode).toBe(200)
      const { data } = res.json()
      expect(data).toHaveLength(2)
      expect(
        data.every((g: { hotel_id?: string }) => g.hotel_id !== HOTEL_B_ID)
      ).toBe(true)
      expect(data.find((g: { grupo: string }) => g.grupo === 'A1').master).toBe(
        'S'
      )
      expect(data.find((g: { grupo: string }) => g.grupo === 'A2').master).toBe(
        'N'
      )
    })
  })

  describe('POST /grupos', () => {
    it('creates a grupo and returns 201', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/grupos',
        cookies: { token },
        payload: {
          grupo: 'Recepcionista',
          descricao: 'Acesso à recepção',
          status: 'S',
        },
      })
      expect(res.statusCode).toBe(201)
      const body = res.json()
      expect(body.grupo).toBe('Recepcionista')
      expect(body.hotel_id).toBe(HOTEL_ID)
    })

    it('defaults master to N when omitted', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/grupos',
        cookies: { token },
        payload: { grupo: 'Sem master' },
      })
      expect(res.statusCode).toBe(201)
      expect(res.json().master).toBe('N')
    })

    it('creates a grupo with master S', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/grupos',
        cookies: { token },
        payload: { grupo: 'Com master', master: 'S' },
      })
      expect(res.statusCode).toBe(201)
      expect(res.json().master).toBe('S')
    })

    it('returns 400 for an invalid master and creates nothing', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/grupos',
        cookies: { token },
        payload: { grupo: 'Invalido', master: 'X' },
      })
      expect(res.statusCode).toBe(400)
      const list = await groupRepo.list(HOTEL_ID, { pagina: 1, limite: 50 })
      expect(list.data).toHaveLength(0)
    })

    it('ignores hotel_id from the body and uses the JWT hotel', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/grupos',
        cookies: { token },
        payload: { grupo: 'Spoof', master: 'S', hotel_id: HOTEL_B_ID },
      })
      expect(res.statusCode).toBe(201)
      expect(res.json().hotel_id).toBe(HOTEL_ID)
      const other = await groupRepo.list(HOTEL_B_ID, { pagina: 1, limite: 50 })
      expect(other.data).toHaveLength(0)
    })
  })

  describe('GET /grupos/:id', () => {
    it('returns grupo by id', async () => {
      const g = await groupRepo.create({ hotel_id: HOTEL_ID, grupo: 'G1' })
      const res = await app.inject({
        method: 'GET',
        url: `/grupos/${g.id}`,
        cookies: { token },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().id).toBe(g.id)
    })

    it('includes master in the detail', async () => {
      const g = await groupRepo.create({
        hotel_id: HOTEL_ID,
        grupo: 'G1',
        master: 'S',
      })
      const res = await app.inject({
        method: 'GET',
        url: `/grupos/${g.id}`,
        cookies: { token },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().master).toBe('S')
    })

    it('returns 404 for a group of another hotel', async () => {
      const g = await groupRepo.create({
        hotel_id: HOTEL_B_ID,
        grupo: 'B1',
        master: 'S',
      })
      const res = await app.inject({
        method: 'GET',
        url: `/grupos/${g.id}`,
        cookies: { token },
      })
      expect(res.statusCode).toBe(404)
    })

    it('returns 404 when not found', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/grupos/missing',
        cookies: { token },
      })
      expect(res.statusCode).toBe(404)
    })
  })

  describe('PUT /grupos/:id', () => {
    it('updates a grupo', async () => {
      const g = await groupRepo.create({ hotel_id: HOTEL_ID, grupo: 'G1' })
      const res = await app.inject({
        method: 'PUT',
        url: `/grupos/${g.id}`,
        cookies: { token },
        payload: { grupo: 'G1 Atualizado' },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().grupo).toBe('G1 Atualizado')
    })

    it('updates master to S', async () => {
      const g = await groupRepo.create({ hotel_id: HOTEL_ID, grupo: 'G1' })
      const res = await app.inject({
        method: 'PUT',
        url: `/grupos/${g.id}`,
        cookies: { token },
        payload: { master: 'S' },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().master).toBe('S')
    })

    it('keeps master when the update omits it', async () => {
      const g = await groupRepo.create({
        hotel_id: HOTEL_ID,
        grupo: 'G1',
        master: 'S',
      })
      const res = await app.inject({
        method: 'PUT',
        url: `/grupos/${g.id}`,
        cookies: { token },
        payload: { grupo: 'Novo nome' },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().master).toBe('S')
    })

    it('returns 400 for an invalid master and leaves the group unchanged', async () => {
      const g = await groupRepo.create({ hotel_id: HOTEL_ID, grupo: 'G1' })
      const res = await app.inject({
        method: 'PUT',
        url: `/grupos/${g.id}`,
        cookies: { token },
        payload: { master: 'X' },
      })
      expect(res.statusCode).toBe(400)
      expect((await groupRepo.findById(g.id, HOTEL_ID))?.master).toBe('N')
    })

    it('returns 404 for an unknown id', async () => {
      const res = await app.inject({
        method: 'PUT',
        url: '/grupos/missing',
        cookies: { token },
        payload: { master: 'S' },
      })
      expect(res.statusCode).toBe(404)
    })

    it('returns 404 for another hotel group and keeps its master', async () => {
      const g = await groupRepo.create({
        hotel_id: HOTEL_B_ID,
        grupo: 'B1',
        master: 'S',
      })
      const res = await app.inject({
        method: 'PUT',
        url: `/grupos/${g.id}`,
        cookies: { token },
        payload: { master: 'N' },
      })
      expect(res.statusCode).toBe(404)
      expect((await groupRepo.findById(g.id, HOTEL_B_ID))?.master).toBe('S')
    })
  })

  describe('DELETE /grupos/:id', () => {
    it('deletes a grupo and returns 204', async () => {
      const g = await groupRepo.create({ hotel_id: HOTEL_ID, grupo: 'G1' })
      const res = await app.inject({
        method: 'DELETE',
        url: `/grupos/${g.id}`,
        cookies: { token },
      })
      expect(res.statusCode).toBe(204)
    })

    it('returns 409 when grupo has linked users', async () => {
      const g = await groupRepo.create({ hotel_id: HOTEL_ID, grupo: 'G1' })
      groupRepo.setLinkedUsers(g.id, true)
      const res = await app.inject({
        method: 'DELETE',
        url: `/grupos/${g.id}`,
        cookies: { token },
      })
      expect(res.statusCode).toBe(409)
    })
  })
})
