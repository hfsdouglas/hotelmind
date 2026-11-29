import fastifyCookie from '@fastify/cookie'
import { fastifyJwt } from '@fastify/jwt'
import type { CnpjLookupResult } from '@hotelmind/contracts'
import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeCnpjFetcher } from '@/http/brasil_api/in-memory/fake_cnpj_fetcher'
import adminAuthPlugin from '@/plugins/admin_auth_plugin'
import authPlugin from '@/plugins/auth_plugin'
import { setRateLimit } from '@/plugins/rate_limit_plugin'
import { admin_cnpjs_routes } from './cnpjs_routes'

const HOTEL_A = '0b9a3f0e-5a7e-4c1e-9d4a-6f1f3f9b2a11'
const TEST_SECRET = 'test-jwt-secret-admin-cnpjs'

const FOUND_CNPJ = '19131243000197'
const NOT_FOUND_CNPJ = '11222333000181'
const UNAVAILABLE_CNPJ = '11444777000161'

const COMPANY: CnpjLookupResult = {
  cnpj: FOUND_CNPJ,
  razao_social: 'EMPRESA EXEMPLO LTDA',
  nome_fantasia: 'Exemplo Hotéis',
  email: 'contato@exemplo.com.br',
  telefone: '1133334444',
  cep: '01311000',
  logradouro: 'Avenida Paulista',
  numero: '1000',
  complemento: 'Andar 10',
  bairro: 'Bela Vista',
  cidade: 'São Paulo',
  estado: 'SP',
  cmun: '3550308',
}

const EXACT_KEYS = Object.keys(COMPANY).sort()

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

let fetcher: FakeCnpjFetcher

vi.mock('@/http/brasil_api/fetch_cnpj', () => ({
  fetch_cnpj: vi.fn((cnpj: string) => fetcher.fetch(cnpj)),
}))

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
  await app.register(admin_cnpjs_routes)
  await app.ready()

  return app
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

function make_web_token(app: FastifyInstance) {
  return app.jwt.sign(
    {
      sub: 'user-001',
      user: {
        hotelId: HOTEL_A,
        nomecompleto: 'Recepção',
        email: 'recepcao@hotel.com',
      },
    },
    { expiresIn: '1h' }
  )
}

describe('admin_cnpjs_routes - GET /admin/cnpjs/:cnpj', () => {
  let app: FastifyInstance
  let admin_token: string

  beforeEach(async () => {
    prisma_access.length = 0
    fetcher = new FakeCnpjFetcher()
    fetcher.set_result(FOUND_CNPJ, COMPANY)
    app = await build_app()
    admin_token = make_admin_token(app)
  })

  async function get_cnpj(
    cnpj: string,
    cookies: Record<string, string> | null = { admin_token }
  ) {
    return app.inject({
      method: 'GET',
      url: `/admin/cnpjs/${cnpj}`,
      ...(cookies ? { cookies } : {}),
    })
  }

  describe('auth (CA03)', () => {
    it('returns 401 without cookie and looks up nothing', async () => {
      const res = await get_cnpj(FOUND_CNPJ, null)

      expect(res.statusCode).toBe(401)
      expect(fetcher.calls).toHaveLength(0)
    })

    it('returns 401 with only the web token cookie', async () => {
      const res = await get_cnpj(FOUND_CNPJ, { token: make_web_token(app) })

      expect(res.statusCode).toBe(401)
      expect(fetcher.calls).toHaveLength(0)
    })

    it('returns 401 when a web JWT is sent as admin_token', async () => {
      const res = await get_cnpj(FOUND_CNPJ, {
        admin_token: make_web_token(app),
      })

      expect(res.statusCode).toBe(401)
      expect(fetcher.calls).toHaveLength(0)
    })
  })

  it('returns 200 with exactly the CnpjLookupResult keys (CA02)', async () => {
    const res = await get_cnpj(FOUND_CNPJ)

    expect(res.statusCode).toBe(200)
    expect(res.json()).toStrictEqual(COMPANY)
    expect(Object.keys(res.json()).sort()).toEqual(EXACT_KEYS)
    expect(fetcher.calls).toEqual([FOUND_CNPJ])
  })

  it('strips any extra field the fetch might return (RF03)', async () => {
    fetcher.set_result(FOUND_CNPJ, {
      ...COMPANY,
      qsa: [{ nome_socio: 'SOCIO SECRETO DA SILVA' }],
      cnae_fiscal: 5510801,
    } as never)

    const res = await get_cnpj(FOUND_CNPJ)

    expect(res.statusCode).toBe(200)
    expect(Object.keys(res.json()).sort()).toEqual(EXACT_KEYS)
    expect(res.body).not.toContain('SOCIO SECRETO')
  })

  describe('validation (CA04, CA05)', () => {
    it.each([
      ['13 digits', '1913124300019'],
      ['letters', '1913124300019A'],
      ['all digits equal', '11111111111111'],
      ['invalid check digit', '19131243000198'],
    ])('returns 400 { message } for %s and does not call the fetch', async (_label, cnpj) => {
      const res = await get_cnpj(cnpj)

      expect(res.statusCode).toBe(400)
      expect(res.json()).toHaveProperty('message')
      expect(fetcher.calls).toHaveLength(0)
    })

    it('accepts a URL-encoded masked CNPJ and answers like the unmasked one', async () => {
      const res = await get_cnpj(encodeURIComponent('19.131.243/0001-97'))

      expect(res.statusCode).toBe(200)
      expect(res.json()).toStrictEqual(COMPANY)
      expect(fetcher.calls).toEqual([FOUND_CNPJ])
    })
  })

  describe('upstream failures (CA06)', () => {
    it('returns 404 { message } when the CNPJ is not found', async () => {
      const res = await get_cnpj(NOT_FOUND_CNPJ)

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual({ message: 'CNPJ não encontrado.' })
    })

    it('returns 503 { message }, never 500, when the service is unavailable', async () => {
      fetcher.set_unavailable()

      const res = await get_cnpj(UNAVAILABLE_CNPJ)

      expect(res.statusCode).toBe(503)
      expect(res.json()).toEqual({
        message: 'Serviço de consulta de CNPJ indisponível no momento.',
      })
    })
  })

  it('never reads the database and never returns hotel data (CA08, RNF06)', async () => {
    const res = await get_cnpj(FOUND_CNPJ)

    expect(res.statusCode).toBe(200)
    expect(prisma_access).toEqual([])
    expect(res.body).not.toContain('hotel_id')
  })

  it('limits each client to 30 requests per minute (RNF03)', async () => {
    for (let i = 0; i < 30; i++) {
      const ok = await get_cnpj(FOUND_CNPJ)
      expect(ok.statusCode).toBe(200)
    }
    const limited = await get_cnpj(FOUND_CNPJ)

    expect(limited.statusCode).toBe(429)
  })
})
