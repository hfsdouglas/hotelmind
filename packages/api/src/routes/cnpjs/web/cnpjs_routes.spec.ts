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
import { fetch_cnpj } from '@/http/brasil_api/fetch_cnpj'
import { FakeCnpjFetcher } from '@/http/brasil_api/in-memory/fake_cnpj_fetcher'
import { BrasilApiError, type BrasilApiProvider } from '@/lib/brasil_api'
import adminAuthPlugin from '@/plugins/admin_auth_plugin'
import authPlugin from '@/plugins/auth_plugin'
import { setRateLimit } from '@/plugins/rate_limit_plugin'
import { cnpjs_routes } from './cnpjs_routes'

const HOTEL_A = '0b9a3f0e-5a7e-4c1e-9d4a-6f1f3f9b2a11'
const HOTEL_B = '7c2d1e4f-8b3a-4f6d-a1c2-9e8f7d6c5b44'
const TEST_SECRET = 'test-jwt-secret-cnpjs'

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

const EXACT_KEYS = [
  'bairro',
  'cep',
  'cidade',
  'cmun',
  'cnpj',
  'complemento',
  'email',
  'estado',
  'logradouro',
  'nome_fantasia',
  'numero',
  'razao_social',
  'telefone',
]

/** Raw BrasilAPI `GET /cnpj/v1/{cnpj}` payload, with fields that must never leak. */
function brasil_api_payload(overrides: Record<string, unknown> = {}) {
  return {
    cnpj: FOUND_CNPJ,
    razao_social: 'EMPRESA EXEMPLO LTDA',
    nome_fantasia: '',
    email: 'CONTATO@EXEMPLO.COM.BR',
    ddd_telefone_1: '1133334444',
    ddd_telefone_2: '',
    cep: '01311000',
    logradouro: 'AVENIDA PAULISTA',
    numero: 'S/N',
    complemento: '',
    bairro: 'BELA VISTA',
    municipio: 'SAO PAULO',
    uf: 'SP',
    codigo_municipio_ibge: 3550308,
    qsa: [{ nome_socio: 'SOCIO SECRETO DA SILVA' }],
    cnae_fiscal: 5510801,
    cnaes_secundarios: [{ codigo: 5611201, descricao: 'Restaurantes' }],
    regime_tributario: [{ ano: 2024, forma_de_tributacao: 'LUCRO REAL' }],
    capital_social: 1000000,
    situacao_cadastral: 2,
    ...overrides,
  }
}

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

/**
 * Routes the mocked `fetch_cnpj` through the real fetch with a fake
 * BrasilAPI provider, to verify mapping, normalization and error translation.
 */
async function use_real_fetch_with(get: BrasilApiProvider['get']) {
  const actual = await vi.importActual<
    typeof import('@/http/brasil_api/fetch_cnpj')
  >('@/http/brasil_api/fetch_cnpj')
  const provider = { get } as unknown as BrasilApiProvider
  vi.mocked(fetch_cnpj).mockImplementation((cnpj: string) =>
    actual.fetch_cnpj(cnpj, provider)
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
  await app.register(cnpjs_routes)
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

describe('cnpjs_routes (web) - GET /cnpjs/:cnpj', () => {
  let app: FastifyInstance
  let token_a: string

  beforeEach(async () => {
    prisma_access.length = 0
    vi.mocked(fetch_cnpj).mockImplementation((cnpj: string) =>
      fetcher.fetch(cnpj)
    )
    fetcher = new FakeCnpjFetcher()
    fetcher.set_result(FOUND_CNPJ, COMPANY)
    app = await build_app()
    token_a = make_token(app, HOTEL_A)
  })

  async function get_cnpj(
    cnpj: string,
    cookies: Record<string, string> | null = { token: token_a }
  ) {
    return app.inject({
      method: 'GET',
      url: `/cnpjs/${cnpj}`,
      ...(cookies ? { cookies } : {}),
    })
  }

  describe('auth (CA03)', () => {
    it('returns 401 without cookie and looks up nothing', async () => {
      const res = await get_cnpj(FOUND_CNPJ, null)

      expect(res.statusCode).toBe(401)
      expect(fetcher.calls).toHaveLength(0)
    })

    it('returns 401 with only the admin_token cookie', async () => {
      const res = await get_cnpj(FOUND_CNPJ, {
        admin_token: make_admin_token(app),
      })

      expect(res.statusCode).toBe(401)
      expect(fetcher.calls).toHaveLength(0)
    })
  })

  describe('success (CA01)', () => {
    it('returns 200 with exactly the CnpjLookupResult keys', async () => {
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
        regime_tributario: [],
      } as never)

      const res = await get_cnpj(FOUND_CNPJ)

      expect(res.statusCode).toBe(200)
      expect(Object.keys(res.json()).sort()).toEqual(EXACT_KEYS)
      expect(res.body).not.toContain('SOCIO SECRETO')
      expect(res.body).not.toContain('qsa')
    })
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
    it('returns 404 { message } when the fetch does not find the CNPJ', async () => {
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

    it.each([
      ['BrasilAPI 404', new BrasilApiError('status', 404), 404],
      ['BrasilAPI 400', new BrasilApiError('status', 400), 404],
      ['BrasilAPI 503', new BrasilApiError('status', 503), 503],
      ['BrasilAPI 500', new BrasilApiError('status', 500), 503],
      ['timeout', new BrasilApiError('timeout'), 503],
      ['network error', new BrasilApiError('network'), 503],
    ])('maps %s to %s through the real fetch', async (_label, error, status) => {
      await use_real_fetch_with(vi.fn().mockRejectedValue(error))

      const res = await get_cnpj(FOUND_CNPJ)

      expect(res.statusCode).toBe(status)
      expect(res.json()).toHaveProperty('message')
    })
  })

  describe('BrasilAPI mapping through the real fetch (CA07, RF05, RNF02)', () => {
    it('calls GET /cnpj/v1/{cnpj} with timeout 6000 ms and no retry', async () => {
      const get = vi.fn().mockResolvedValue(brasil_api_payload())
      await use_real_fetch_with(get)

      await get_cnpj(FOUND_CNPJ)

      expect(get).toHaveBeenCalledWith(
        `/cnpj/v1/${FOUND_CNPJ}`,
        expect.objectContaining({ timeout_ms: 6000, retries: 0 })
      )
    })

    it('normalizes the payload and exposes only the public keys', async () => {
      await use_real_fetch_with(vi.fn().mockResolvedValue(brasil_api_payload()))

      const res = await get_cnpj(FOUND_CNPJ)

      expect(res.statusCode).toBe(200)
      expect(res.json()).toStrictEqual({
        cnpj: FOUND_CNPJ,
        razao_social: 'EMPRESA EXEMPLO LTDA',
        nome_fantasia: null,
        email: 'contato@exemplo.com.br',
        telefone: '1133334444',
        cep: '01311000',
        logradouro: 'AVENIDA PAULISTA',
        numero: 'S/N',
        complemento: null,
        bairro: 'BELA VISTA',
        cidade: 'SAO PAULO',
        estado: 'SP',
        cmun: '3550308',
      })
      expect(res.body).not.toContain('SOCIO SECRETO')
      expect(res.body).not.toContain('LUCRO REAL')
      expect(res.body).not.toContain('5510801')
    })

    it('keeps only the digits of ddd_telefone_1', async () => {
      await use_real_fetch_with(
        vi
          .fn()
          .mockResolvedValue(
            brasil_api_payload({ ddd_telefone_1: '(11) 3333-4444' })
          )
      )

      const res = await get_cnpj(FOUND_CNPJ)

      expect(res.json().telefone).toBe('1133334444')
    })

    it.each([
      ['too short', '113333'],
      ['too long', '113333444455'],
      ['empty', ''],
    ])('returns telefone null when ddd_telefone_1 is %s', async (_label, phone) => {
      await use_real_fetch_with(
        vi.fn().mockResolvedValue(brasil_api_payload({ ddd_telefone_1: phone }))
      )

      const res = await get_cnpj(FOUND_CNPJ)

      expect(res.json().telefone).toBeNull()
    })

    it('returns estado null when uf is "EX" (abroad)', async () => {
      await use_real_fetch_with(
        vi.fn().mockResolvedValue(brasil_api_payload({ uf: 'EX' }))
      )

      const res = await get_cnpj(FOUND_CNPJ)

      expect(res.json().estado).toBeNull()
    })

    it('returns cep null when it does not have 8 digits', async () => {
      await use_real_fetch_with(
        vi.fn().mockResolvedValue(brasil_api_payload({ cep: '1234' }))
      )

      const res = await get_cnpj(FOUND_CNPJ)

      expect(res.json().cep).toBeNull()
    })

    it('returns cmun null when codigo_municipio_ibge does not have 7 digits', async () => {
      await use_real_fetch_with(
        vi
          .fn()
          .mockResolvedValue(brasil_api_payload({ codigo_municipio_ibge: 0 }))
      )

      const res = await get_cnpj(FOUND_CNPJ)

      expect(res.json().cmun).toBeNull()
    })
  })

  describe('tenancy (CA08, RNF06)', () => {
    it('answers users of two different hotels with the identical body', async () => {
      const token_b = make_token(app, HOTEL_B)

      const res_a = await get_cnpj(FOUND_CNPJ, { token: token_a })
      const res_b = await get_cnpj(FOUND_CNPJ, { token: token_b })

      expect(res_a.statusCode).toBe(200)
      expect(res_b.statusCode).toBe(200)
      expect(res_b.body).toBe(res_a.body)
    })

    it('never reads the database and never returns hotel data', async () => {
      const res = await get_cnpj(FOUND_CNPJ)

      expect(res.statusCode).toBe(200)
      expect(prisma_access).toEqual([])
      expect(res.body).not.toContain('hotel_id')
      expect(res.body).not.toContain(HOTEL_A)
    })

    it('ignores a hotel_id sent in the query string', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/cnpjs/${FOUND_CNPJ}?hotel_id=${HOTEL_B}`,
        cookies: { token: token_a },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json()).toStrictEqual(COMPANY)
      expect(res.body).not.toContain(HOTEL_B)
    })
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
