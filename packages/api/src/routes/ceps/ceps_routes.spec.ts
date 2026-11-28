import fastifyCookie from '@fastify/cookie'
import { fastifyJwt } from '@fastify/jwt'
import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  InMemoryGuestAddressRepository,
  type StoredGuestAddress,
} from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryHotelAddressRepository } from '@/core/repositories/hotel_addresses/in-memory/in_memory_hotel_address_repository'
import { InMemoryPartnerAddressRepository } from '@/core/repositories/partner_addresses/in-memory/in_memory_partner_address_repository'
import { FakeCepFetcher } from '@/http/brasil_api/in-memory/fake_cep_fetcher'
import authPlugin from '@/plugins/auth_plugin'
import { setRateLimit } from '@/plugins/rate_limit_plugin'
import { ceps_routes } from './ceps_routes'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'
const TEST_SECRET = 'test-jwt-secret-ceps'

const PAULISTA = {
  cep: '01310930',
  logradouro: 'Avenida Paulista',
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
  'estado',
  'logradouro',
  'source',
]

let guest_addresses: InMemoryGuestAddressRepository
let partner_addresses: InMemoryPartnerAddressRepository
let hotel_addresses: InMemoryHotelAddressRepository
let provider: FakeCepFetcher

vi.mock('@/lib/prisma', () => ({ db: {} }))

vi.mock('@/http/brasil_api/fetch_cep', () => ({
  fetch_cep: vi.fn((cep: string) => provider.fetch(cep)),
}))

vi.mock(
  '@/core/repositories/guest_addresses/implementation/postgres_guest_address_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresGuestAddressRepository: vi.fn(function () {
      return guest_addresses
    }),
  })
)

vi.mock(
  '@/core/repositories/partner_addresses/implementation/postgres_partner_address_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresPartnerAddressRepository: vi.fn(function () {
      return partner_addresses
    }),
  })
)

vi.mock(
  '@/core/repositories/hotel_addresses/implementation/postgres_hotel_address_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresHotelAddressRepository: vi.fn(function () {
      return hotel_addresses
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
  setRateLimit(app)
  await app.register(ceps_routes)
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
        email: `recepcao@${hotel_id}.com`,
      },
    },
    { expiresIn: '1h' }
  )
}

/** Guest address of hotel B, with owner data that must never leak. */
function hotel_b_guest_address(
  overrides: Record<string, unknown> = {}
): StoredGuestAddress {
  return {
    id: 'endereco-hospede-b',
    hotel_id: HOTEL_B,
    guest_id: 'hospede-b-1',
    nome_completo: 'Joana Hóspede do Hotel B',
    numero_documento: '52998224725',
    numero_endereco: '1578',
    complemento: 'Apto 91',
    pais_residencia: 'Brasil',
    estrangeiro: false,
    updated_at: new Date('2026-11-01T00:00:00.000Z'),
    ...PAULISTA,
    ...overrides,
  } as StoredGuestAddress
}

describe('ceps_routes - GET /ceps/:cep', () => {
  let app: FastifyInstance
  let token_a: string

  /** Saved guest addresses and the CEPs the fallback asked for. */
  const memory_repo = () => ({
    items: guest_addresses.items,
    calls: guest_addresses.cep_calls,
  })

  beforeEach(async () => {
    guest_addresses = new InMemoryGuestAddressRepository()
    partner_addresses = new InMemoryPartnerAddressRepository()
    hotel_addresses = new InMemoryHotelAddressRepository()
    provider = new FakeCepFetcher()
    app = await build_app()
    token_a = make_token(app, HOTEL_A)
  })

  async function get_cep(cep: string, token: string | null = token_a) {
    return app.inject({
      method: 'GET',
      url: `/ceps/${cep}`,
      ...(token ? { cookies: { token } } : {}),
    })
  }

  describe('auth and validation (CA10)', () => {
    it('returns 401 without JWT and looks up nothing', async () => {
      const res = await get_cep('01310930', null)

      expect(res.statusCode).toBe(401)
      expect(provider.calls).toHaveLength(0)
      expect(memory_repo().calls).toHaveLength(0)
    })

    it.each([
      ['123'],
      ['013109300'],
      ['ABCDEFGH'],
    ])('returns 400 for /ceps/%s and looks up nothing', async cep => {
      const res = await get_cep(cep)

      expect(res.statusCode).toBe(400)
      expect(res.json()).toHaveProperty('message')
      expect(provider.calls).toHaveLength(0)
      expect(memory_repo().calls).toHaveLength(0)
    })

    it('accepts a CEP with hyphen', async () => {
      provider.set_result(PAULISTA)

      const res = await get_cep('01310-930')

      expect(res.statusCode).toBe(200)
      expect(provider.calls).toEqual(['01310930'])
    })
  })

  describe('provider available', () => {
    it('returns 200 with source "brasil_api" and the IBGE cmun, without reading saved addresses even when the CEP is saved (CA04)', async () => {
      memory_repo().items.push(
        hotel_b_guest_address({ logradouro: 'Av. Paulista (salvo)' })
      )
      provider.set_result(PAULISTA)

      const res = await get_cep('01310930')

      expect(res.statusCode).toBe(200)
      expect(res.json()).toStrictEqual({ ...PAULISTA, source: 'brasil_api' })
      expect(provider.calls).toEqual(['01310930'])
      expect(memory_repo().calls).toHaveLength(0)
    })

    it('returns 404 { message } without fallback when the provider does not find the CEP, even if it is saved (CA09)', async () => {
      memory_repo().items.push(hotel_b_guest_address())
      provider.set_result(null)

      const res = await get_cep('01310930')

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual({ message: 'CEP não encontrado.' })
      expect(memory_repo().calls).toHaveLength(0)
      expect(res.body).not.toContain('Avenida Paulista')
    })
  })

  describe('provider unavailable: system fallback', () => {
    beforeEach(() => provider.set_unavailable())

    it('returns 200 with source "system" from a saved address (CA05)', async () => {
      memory_repo().items.push(hotel_b_guest_address())

      const res = await get_cep('01310930')

      expect(res.statusCode).toBe(200)
      expect(res.json()).toStrictEqual({ ...PAULISTA, source: 'system' })
    })

    it('hotel A reading a CEP only stored by a hotel B guest gets exactly the 7 public keys (CA06)', async () => {
      memory_repo().items.push(hotel_b_guest_address())

      const res = await get_cep('01310930')

      expect(res.statusCode).toBe(200)
      expect(Object.keys(res.json()).sort()).toEqual(EXACT_KEYS)
      for (const leaked of [
        HOTEL_B,
        'hospede-b-1',
        'endereco-hospede-b',
        'Joana',
        '52998224725',
        '1578',
        'Apto 91',
      ]) {
        expect(res.body).not.toContain(leaked)
      }
    })

    it('strips any extra field a repository might return: the response schema is strict (CA06)', async () => {
      vi.spyOn(partner_addresses, 'find_latest_by_cep').mockResolvedValue({
        ...PAULISTA,
        updated_at: new Date('2026-11-01T00:00:00.000Z'),
        id: 'endereco-x',
        hotel_id: HOTEL_B,
        nome_completo: 'Dono Vazado',
        numero_endereco: '999',
        complemento: 'Casa 3',
      } as never)

      const res = await get_cep('01310930')

      expect(res.statusCode).toBe(200)
      expect(Object.keys(res.json()).sort()).toEqual(EXACT_KEYS)
      expect(res.body).not.toContain('Dono Vazado')
      expect(res.body).not.toContain(HOTEL_B)
      expect(res.body).not.toContain('Casa 3')
    })

    it('returns 503 when only rows without cmun or marked estrangeiro exist (CA07)', async () => {
      memory_repo().items.push(
        hotel_b_guest_address({ id: 'sem-cmun', cmun: null }),
        hotel_b_guest_address({ id: 'estrangeiro', estrangeiro: true })
      )

      const res = await get_cep('01310930')

      expect(res.statusCode).toBe(503)
      expect(res.body).not.toContain('Avenida Paulista')
    })

    it('returns 503 { message }, never 500, when nothing is saved (CA08, RNF05)', async () => {
      const res = await get_cep('00000000')

      expect(res.statusCode).toBe(503)
      expect(res.json()).toEqual({
        message: 'Serviço de consulta de endereços indisponível no momento.',
      })
    })
  })

  it('limits each client to 60 requests per minute (RNF02)', async () => {
    provider.set_result(PAULISTA)

    for (let i = 0; i < 60; i++) {
      const ok = await get_cep('01310930')
      expect(ok.statusCode).toBe(200)
    }
    const limited = await get_cep('01310930')

    expect(limited.statusCode).toBe(429)
  })
})
