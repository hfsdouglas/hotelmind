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
import { InMemoryUserRepository } from '@/core/repositories/users/in-memory/in_memory_user_repository'
import authPlugin from '@/plugins/auth_plugin'
import { perfil_routes } from '@/routes/perfil/perfil_routes'

const HOTEL_A = 'hotel-001'
const HOTEL_B = 'hotel-002'
const USER_A = 'user-a'
const USER_B = 'user-b'
const USER_A_SENHA = 'senha-atual-1'
const OLD_AVATAR = 'data:image/png;base64,AAAA'
const TEST_SECRET = 'test-jwt-secret'
const MAX_BYTES = 1_048_576

let userRepo: InMemoryUserRepository

vi.mock('@/lib/prisma', () => ({ db: {} }))

vi.mock('@/lib/bcrypt_password_hasher', () => ({
  // biome-ignore lint/complexity/useArrowFunction: constructor function
  BcryptPasswordHasher: vi.fn().mockImplementation(function () {
    return {
      compare: async (plain: string, hashed: string) => plain === hashed,
    }
  }),
}))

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
  await app.register(perfil_routes)
  await app.ready()
  return app
}

function make_token(
  app: FastifyInstance,
  opts: { sub?: string; hotelId?: string; suporte?: boolean } = {}
) {
  return app.jwt.sign(
    {
      sub: opts.sub ?? USER_A,
      user: {
        hotelId: opts.hotelId ?? HOTEL_A,
        nomecompleto: 'Test',
        email: 't@t.com',
      },
      ...(opts.suporte
        ? { suporte: { administratorId: 'adm-1', administratorNome: 'Adm' } }
        : {}),
    },
    { expiresIn: '1h' }
  )
}

function make_user(id: string, hotel_id: string, senha: string) {
  return new User({
    id,
    hotel_id,
    nome_completo: `Nome ${id}`,
    email: `${id}@test.com`,
    senha,
    nascimento: new Date('1990-01-01'),
    genero: 'Feminino',
    celular: '11999999999',
    cpf: `cpf-${id}`,
    avatar: OLD_AVATAR,
  })
}

function data_url(mime: string, bytes: number): string {
  return `data:${mime};base64,${Buffer.alloc(bytes, 1).toString('base64')}`
}

describe('perfil_routes', () => {
  let app: FastifyInstance
  let token: string

  async function stored(id: string, hotel_id: string): Promise<User> {
    const user = await userRepo.findById(id, hotel_id)
    if (!user) throw new Error('seed missing')
    return user
  }

  function put(payload: unknown, cookie = token) {
    return app.inject({
      method: 'PUT',
      url: '/perfil',
      cookies: { token: cookie },
      payload: payload as Record<string, unknown>,
    })
  }

  beforeEach(async () => {
    userRepo = new InMemoryUserRepository()
    userRepo.seed(make_user(USER_A, HOTEL_A, USER_A_SENHA))
    userRepo.seed(make_user(USER_B, HOTEL_B, 'senha-b-1234'))
    app = await build_app()
    token = make_token(app)
  })

  describe('GET /perfil', () => {
    it('returns 401 without a cookie', async () => {
      const res = await app.inject({ method: 'GET', url: '/perfil' })
      expect(res.statusCode).toBe(401)
    })

    it('returns the Perfil of the token user only', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/perfil',
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json()).toEqual({
        id: USER_A,
        nome_completo: `Nome ${USER_A}`,
        email: `${USER_A}@test.com`,
        avatar: OLD_AVATAR,
      })
    })

    it('never returns user B of another hotel to token A', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/perfil',
        cookies: { token },
      })
      expect(res.json().id).not.toBe(USER_B)
      expect(JSON.stringify(res.json())).not.toContain(USER_B)
    })

    it('returns 404 when the token sub belongs to a user of another hotel', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/perfil',
        cookies: { token: make_token(app, { sub: USER_B, hotelId: HOTEL_A }) },
      })
      expect(res.statusCode).toBe(404)
      expect(res.json().message).toBe('Usuário não encontrado.')
    })
  })

  describe('PUT /perfil - avatar', () => {
    it('returns 401 without a cookie', async () => {
      const res = await app.inject({
        method: 'PUT',
        url: '/perfil',
        payload: { avatar: null },
      })
      expect(res.statusCode).toBe(401)
    })

    it('updates the avatar and a later GET reflects it', async () => {
      const avatar = data_url('image/png', 100)

      const res = await put({ avatar })
      const get = await app.inject({
        method: 'GET',
        url: '/perfil',
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json()).toEqual({
        id: USER_A,
        nome_completo: `Nome ${USER_A}`,
        email: `${USER_A}@test.com`,
        avatar,
      })
      expect(get.json().avatar).toBe(avatar)
    })

    it('removes the avatar when null is sent', async () => {
      const res = await put({ avatar: null })
      expect(res.statusCode).toBe(200)
      expect(res.json().avatar).toBeNull()
    })

    it('accepts a body between 1 MiB and 2 MiB (route bodyLimit above the default)', async () => {
      const avatar = data_url('image/png', MAX_BYTES)
      expect(avatar.length).toBeGreaterThan(1024 * 1024)

      const res = await put({ avatar })

      expect(res.statusCode).toBe(200)
    })

    it('returns 422 for a gif avatar and writes nothing', async () => {
      const res = await put({ avatar: data_url('image/gif', 10) })

      expect(res.statusCode).toBe(422)
      expect(res.json().message).toBe(
        'Formato inválido. Use PNG, JPEG ou WEBP.'
      )
      expect((await stored(USER_A, HOTEL_A)).avatar).toBe(OLD_AVATAR)
    })

    it('returns 422 for an avatar above 1 MiB decoded', async () => {
      const res = await put({ avatar: data_url('image/png', MAX_BYTES + 1) })

      expect(res.statusCode).toBe(422)
      expect(res.json().message).toBe('A foto deve ter no máximo 1 MB.')
      expect((await stored(USER_A, HOTEL_A)).avatar).toBe(OLD_AVATAR)
    })

    it('returns 413 for a body above 2 MiB', async () => {
      const res = await put({ avatar: data_url('image/png', 3 * 1024 * 1024) })

      expect(res.statusCode).toBe(413)
      expect((await stored(USER_A, HOTEL_A)).avatar).toBe(OLD_AVATAR)
    })

    it('returns 400 for an empty body', async () => {
      const res = await put({})

      expect(res.statusCode).toBe(400)
      expect(JSON.stringify(res.json())).toContain(
        'Nenhuma alteração informada.'
      )
    })

    it.each([
      'id',
      'hotel_id',
    ])('returns 400 when the body carries the extra key %s', async key => {
      const res = await put({ avatar: null, [key]: USER_B })
      expect(res.statusCode).toBe(400)
    })

    it('updating the avatar as A leaves user B of another hotel unchanged', async () => {
      await put({ avatar: data_url('image/png', 50) })

      expect((await stored(USER_B, HOTEL_B)).avatar).toBe(OLD_AVATAR)
    })

    it('returns 404 when the token sub belongs to another hotel and does not write', async () => {
      const res = await put(
        { avatar: null },
        make_token(app, { sub: USER_B, hotelId: HOTEL_A })
      )

      expect(res.statusCode).toBe(404)
      expect((await stored(USER_B, HOTEL_B)).avatar).toBe(OLD_AVATAR)
    })
  })

  describe('PUT /perfil - password', () => {
    const VALID = {
      senha_atual: USER_A_SENHA,
      nova_senha: 'NovaSenha123',
      confirmacao_nova_senha: 'NovaSenha123',
    }

    it('changes the password and returns 200', async () => {
      const res = await put(VALID)

      expect(res.statusCode).toBe(200)
      expect(res.json()).not.toHaveProperty('senha')
      expect((await stored(USER_A, HOTEL_A)).senha).toBe('NovaSenha123')
    })

    it('returns 400 for a partial password trio', async () => {
      const res = await put({ nova_senha: 'NovaSenha123' })

      expect(res.statusCode).toBe(400)
      expect((await stored(USER_A, HOTEL_A)).senha).toBe(USER_A_SENHA)
    })

    it('returns 400 for a new password with 7 characters', async () => {
      const res = await put({
        ...VALID,
        nova_senha: '1234567',
        confirmacao_nova_senha: '1234567',
      })
      expect(res.statusCode).toBe(400)
    })

    it('returns 400 when the confirmation does not match', async () => {
      const res = await put({
        ...VALID,
        confirmacao_nova_senha: 'Diferente123',
      })

      expect(res.statusCode).toBe(400)
      expect(JSON.stringify(res.json())).toContain('As senhas não conferem.')
    })

    it('returns 422 (not 401) for a wrong current password and writes nothing', async () => {
      const res = await put({
        ...VALID,
        senha_atual: 'senha-errada',
        avatar: null,
      })

      expect(res.statusCode).toBe(422)
      expect(res.statusCode).not.toBe(401)
      expect(res.json().message).toBe('Senha atual incorreta.')
      const user = await stored(USER_A, HOTEL_A)
      expect(user.senha).toBe(USER_A_SENHA)
      expect(user.avatar).toBe(OLD_AVATAR)
    })

    it('returns 422 when the new password equals the current one', async () => {
      const res = await put({
        senha_atual: USER_A_SENHA,
        nova_senha: USER_A_SENHA,
        confirmacao_nova_senha: USER_A_SENHA,
      })

      expect(res.statusCode).toBe(422)
      expect(res.json().message).toBe(
        'A nova senha deve ser diferente da senha atual.'
      )
    })

    it('returns 403 in a support session and writes nothing', async () => {
      const res = await put(VALID, make_token(app, { suporte: true }))

      expect(res.statusCode).toBe(403)
      expect(res.json().message).toBe(
        'A senha não pode ser alterada durante uma sessão de suporte.'
      )
      expect((await stored(USER_A, HOTEL_A)).senha).toBe(USER_A_SENHA)
    })

    it('allows an avatar-only change in a support session', async () => {
      const res = await put(
        { avatar: null },
        make_token(app, { suporte: true })
      )
      expect(res.statusCode).toBe(200)
    })

    it('changing the password as A never changes user B of another hotel', async () => {
      await put(VALID)

      expect((await stored(USER_B, HOTEL_B)).senha).toBe('senha-b-1234')
    })
  })
})
