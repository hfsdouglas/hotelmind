import fastifyCookie from '@fastify/cookie'
import { fastifyJwt } from '@fastify/jwt'
import type { GuestAddress } from '@hotelmind/contracts'
import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import authPlugin from '@/plugins/auth_plugin'
import { guests_routes } from '@/routes/guests/guests_routes'

const HOTEL_ID = 'hotel-001'
const HOTEL_B_ID = 'hotel-002'
const USER_ID = 'user-001'
const TEST_SECRET = 'test-jwt-secret'
const VALID_CPF = '52998224725'
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000'
const NOT_FOUND = { message: 'Hóspede não encontrado.' }

let guestRepo: InMemoryGuestRepository
let addressRepo: InMemoryGuestAddressRepository

vi.mock('@/lib/prisma', () => ({ db: {} }))

vi.mock(
  '@/core/repositories/guest_addresses/implementation/postgres_guest_address_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function
    PostgresGuestAddressRepository: vi.fn().mockImplementation(function () {
      return addressRepo
    }),
  })
)

vi.mock(
  '@/core/repositories/guests/implementation/postgres_guest_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function
    PostgresGuestRepository: vi.fn().mockImplementation(function () {
      return guestRepo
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
  await app.register(guests_routes)
  await app.ready()

  return app
}

function make_token(app: FastifyInstance, hotelId = HOTEL_ID) {
  return app.jwt.sign(
    {
      sub: USER_ID,
      user: { hotelId, nomecompleto: 'Recepção', email: 'r@hotel.com' },
    },
    { expiresIn: '1h' }
  )
}

const address = {
  logradouro: 'Rua das Flores',
  numero_endereco: '10',
  complemento: null,
  bairro: 'Centro',
  cidade: 'São Paulo',
  estado: 'SP',
  cep: '01001000',
  pais_residencia: 'Brasil',
}

/** Seeds a guest and its address straight in the in-memory repositories. */
async function seed_guest(
  hotel_id: string,
  nome_completo: string,
  endereco: Omit<GuestAddress, 'estrangeiro' | 'cmun'> &
    Partial<Pick<GuestAddress, 'estrangeiro' | 'cmun'>>
) {
  const guest = await guestRepo.create(hotel_id, { nome_completo })
  await addressRepo.create(hotel_id, guest.id, {
    ...endereco,
    estrangeiro: endereco.estrangeiro ?? false,
    cmun: endereco.cmun ?? null,
  })
  return guest
}

describe('guests_routes', () => {
  let app: FastifyInstance
  let token: string

  beforeEach(async () => {
    guestRepo = new InMemoryGuestRepository()
    addressRepo = new InMemoryGuestAddressRepository()
    app = await build_app()
    token = make_token(app)
  })

  describe('authentication', () => {
    it.each([
      ['GET', '/guests'],
      ['GET', `/guests/${UNKNOWN_ID}`],
      ['POST', '/guests'],
      ['PUT', `/guests/${UNKNOWN_ID}`],
      ['DELETE', `/guests/${UNKNOWN_ID}`],
      ['GET', '/guests/lookup?telefone=11987654321'],
      ['GET', '/guests/lookup?email=maria%40example.com'],
    ] as const)('returns 401 on %s %s without JWT', async (method, url) => {
      const res = await app.inject({
        method,
        url,
        payload:
          method === 'POST' || method === 'PUT'
            ? { nome_completo: 'Maria Silva' }
            : undefined,
      })

      expect(res.statusCode).toBe(401)
    })
  })

  describe('GET /guests', () => {
    it('returns the paginated list with the root contract meta', async () => {
      await guestRepo.create(HOTEL_ID, { nome_completo: 'Maria Silva' })
      await guestRepo.create(HOTEL_ID, { nome_completo: 'Ana Souza' })
      await guestRepo.create(HOTEL_ID, { nome_completo: 'Carlos Pereira' })

      const res = await app.inject({
        method: 'GET',
        url: '/guests?pagina=1&limite=2',
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body.data).toHaveLength(2)
      expect(body.meta).toEqual({
        pagina: 1,
        limite: 2,
        total: 3,
        ultima_pagina: 2,
      })
    })

    it('defaults to pagina 1, limite 50 and nome_completo ascending', async () => {
      await guestRepo.create(HOTEL_ID, { nome_completo: 'Maria Silva' })
      await guestRepo.create(HOTEL_ID, { nome_completo: 'Ana Souza' })

      const res = await app.inject({
        method: 'GET',
        url: '/guests',
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body.meta.pagina).toBe(1)
      expect(body.meta.limite).toBe(50)
      expect(
        body.data.map((g: { nome_completo: string }) => g.nome_completo)
      ).toEqual(['Ana Souza', 'Maria Silva'])
    })

    it('lists only guests of the JWT hotel', async () => {
      await guestRepo.create(HOTEL_ID, { nome_completo: 'Maria Silva' })
      await guestRepo.create(HOTEL_B_ID, { nome_completo: 'Maria Outro Hotel' })

      const res = await app.inject({
        method: 'GET',
        url: '/guests',
        cookies: { token },
      })

      const body = res.json()
      expect(
        body.data.map((g: { nome_completo: string }) => g.nome_completo)
      ).toEqual(['Maria Silva'])
      expect(body.meta.total).toBe(1)
    })

    it('never finds another hotel guest through the search', async () => {
      await guestRepo.create(HOTEL_B_ID, {
        nome_completo: 'Maria Outro Hotel',
        tipo_documento: 'cpf',
        numero_documento: VALID_CPF,
      })

      const res = await app.inject({
        method: 'GET',
        url: `/guests?busca=${VALID_CPF}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().data).toEqual([])
      expect(res.json().meta.total).toBe(0)
    })

    it('searches case-insensitively', async () => {
      await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
        email: 'maria@example.com',
      })
      await guestRepo.create(HOTEL_ID, { nome_completo: 'Ana Souza' })

      const res = await app.inject({
        method: 'GET',
        url: '/guests?busca=MARIA%40EXAMPLE',
        cookies: { token },
      })

      expect(res.json().data).toHaveLength(1)
      expect(res.json().data[0].nome_completo).toBe('Maria Silva')
    })

    it('finds a guest by the formatted CPF and phone (RF03)', async () => {
      await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
        tipo_documento: 'cpf',
        numero_documento: VALID_CPF,
        telefone: '11987654321',
      })
      await guestRepo.create(HOTEL_ID, { nome_completo: 'Ana Souza' })

      const by_cpf = await app.inject({
        method: 'GET',
        url: `/guests?busca=${encodeURIComponent('529.982.247-25')}`,
        cookies: { token },
      })
      const by_phone = await app.inject({
        method: 'GET',
        url: `/guests?busca=${encodeURIComponent('(11) 98765-4321')}`,
        cookies: { token },
      })

      expect(
        by_cpf
          .json()
          .data.map((g: { nome_completo: string }) => g.nome_completo)
      ).toEqual(['Maria Silva'])
      expect(
        by_phone
          .json()
          .data.map((g: { nome_completo: string }) => g.nome_completo)
      ).toEqual(['Maria Silva'])
    })

    it('never finds another hotel guest through a formatted term (CA08)', async () => {
      await guestRepo.create(HOTEL_B_ID, {
        nome_completo: 'Maria Outro Hotel',
        tipo_documento: 'cpf',
        numero_documento: VALID_CPF,
        telefone: '11987654321',
      })

      const res = await app.inject({
        method: 'GET',
        url: `/guests?busca=${encodeURIComponent('(11) 98765-4321')}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().data).toEqual([])
    })

    it('ignores hotel_id in the query string', async () => {
      await guestRepo.create(HOTEL_B_ID, { nome_completo: 'Maria Outro Hotel' })

      const res = await app.inject({
        method: 'GET',
        url: `/guests?hotel_id=${HOTEL_B_ID}`,
        cookies: { token },
      })

      expect(res.json().data ?? []).toEqual([])
    })

    it.each([
      ['an unsupported ordenar_por', 'ordenar_por=email'],
      ['an invalid direcao', 'direcao=up'],
      ['limite above 250', 'limite=251'],
      ['pagina zero', 'pagina=0'],
    ])('returns 400 for %s', async (_case, query) => {
      const res = await app.inject({
        method: 'GET',
        url: `/guests?${query}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(400)
    })
  })

  describe('GET /guests/lookup (CA07)', () => {
    it('returns the single guest matching the phone with ambiguous false', async () => {
      const maria = await seed_guest(HOTEL_ID, 'Maria Silva', address)
      await guestRepo.update(HOTEL_ID, maria.id, {
        nome_completo: 'Maria Silva',
        telefone: '11987654321',
      })

      const res = await app.inject({
        method: 'GET',
        url: `/guests/lookup?telefone=${encodeURIComponent('(11) 98765-4321')}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body.ambiguous).toBe(false)
      expect(body.guest).toMatchObject({
        id: maria.id,
        nome_completo: 'Maria Silva',
        telefone: '11987654321',
      })
      expect(body.guest.endereco).toMatchObject({ cidade: 'São Paulo' })
    })

    it('returns the single guest matching the e-mail case-insensitively', async () => {
      const maria = await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
        email: 'maria@example.com',
      })

      const res = await app.inject({
        method: 'GET',
        url: '/guests/lookup?email=MARIA%40Example.com',
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().ambiguous).toBe(false)
      expect(res.json().guest.id).toBe(maria.id)
    })

    it('returns guest null and ambiguous false without a match', async () => {
      await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
        telefone: '11987654321',
      })

      const res = await app.inject({
        method: 'GET',
        url: '/guests/lookup?telefone=11900000000',
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json()).toEqual({ guest: null, ambiguous: false })
    })

    it('returns guest null and ambiguous true with two or more matches', async () => {
      await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
        email: 'familia@example.com',
      })
      await guestRepo.create(HOTEL_ID, {
        nome_completo: 'João Silva',
        email: 'familia@example.com',
      })

      const res = await app.inject({
        method: 'GET',
        url: '/guests/lookup?email=familia%40example.com',
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json()).toEqual({ guest: null, ambiguous: true })
    })

    it.each([
      ['no parameter', ''],
      ['both parameters', '?telefone=11987654321&email=maria%40example.com'],
      ['an empty telefone', '?telefone='],
    ])('returns 400 with %s', async (_case, query) => {
      const res = await app.inject({
        method: 'GET',
        url: `/guests/lookup${query}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(400)
    })

    it('never returns a guest of another hotel with the same phone or e-mail (CA08)', async () => {
      await guestRepo.create(HOTEL_B_ID, {
        nome_completo: 'Maria Outro Hotel',
        telefone: '11987654321',
        email: 'maria@example.com',
      })

      const by_phone = await app.inject({
        method: 'GET',
        url: '/guests/lookup?telefone=11987654321',
        cookies: { token },
      })
      const by_email = await app.inject({
        method: 'GET',
        url: '/guests/lookup?email=maria%40example.com',
        cookies: { token },
      })

      expect(by_phone.statusCode).toBe(200)
      expect(by_phone.json()).toEqual({ guest: null, ambiguous: false })
      expect(by_email.json()).toEqual({ guest: null, ambiguous: false })
    })

    it('ignores hotel_id in the query string', async () => {
      await guestRepo.create(HOTEL_B_ID, {
        nome_completo: 'Maria Outro Hotel',
        telefone: '11987654321',
      })

      const res = await app.inject({
        method: 'GET',
        url: `/guests/lookup?telefone=11987654321&hotel_id=${HOTEL_B_ID}`,
        cookies: { token },
      })

      expect(res.json().guest ?? null).toBeNull()
    })
  })

  describe('GET /guests/:id', () => {
    it('returns the guest with its address', async () => {
      const guest = await seed_guest(HOTEL_ID, 'Maria Silva', address)

      const res = await app.inject({
        method: 'GET',
        url: `/guests/${guest.id}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json()).toMatchObject({
        id: guest.id,
        nome_completo: 'Maria Silva',
        endereco: address,
      })
    })

    it('returns 404 for a guest of another hotel', async () => {
      const other = await guestRepo.create(HOTEL_B_ID, {
        nome_completo: 'Maria Outro Hotel',
      })

      const res = await app.inject({
        method: 'GET',
        url: `/guests/${other.id}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual(NOT_FOUND)
    })

    it('returns 404 for an unknown guest', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/guests/${UNKNOWN_ID}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual(NOT_FOUND)
    })
  })

  describe('POST /guests', () => {
    it('creates the guest with address and returns 201', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: {
          nome_completo: 'Maria Silva',
          tipo_documento: 'cpf',
          numero_documento: '529.982.247-25',
          data_nascimento: '1990-05-20',
          email: 'maria@example.com',
          endereco: address,
        },
      })

      expect(res.statusCode).toBe(201)
      const body = res.json()
      expect(body).toMatchObject({
        nome_completo: 'Maria Silva',
        tipo_documento: 'cpf',
        numero_documento: VALID_CPF,
        data_nascimento: '1990-05-20',
        email: 'maria@example.com',
        endereco: address,
      })
      expect(body.id).toEqual(expect.any(String))
      expect(await guestRepo.find_by_id(HOTEL_ID, body.id)).not.toBeNull()
    })

    it('creates a guest with only the full name', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: { nome_completo: 'Ana Souza' },
      })

      expect(res.statusCode).toBe(201)
      expect(res.json().endereco).toBeNull()
    })

    it('stores the guest in the JWT hotel even when the body sends hotel_id', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: { nome_completo: 'Maria Silva', hotel_id: HOTEL_B_ID },
      })

      expect(res.statusCode).toBe(201)
      const id = res.json().id
      expect(await guestRepo.find_by_id(HOTEL_ID, id)).not.toBeNull()
      expect(await guestRepo.find_by_id(HOTEL_B_ID, id)).toBeNull()
    })

    it.each([
      ['nome_completo missing', {}],
      ['nome_completo empty', { nome_completo: '' }],
      [
        'tipo_documento without numero',
        { nome_completo: 'Maria Silva', tipo_documento: 'rg' },
      ],
      [
        'numero without tipo_documento',
        { nome_completo: 'Maria Silva', numero_documento: '123456' },
      ],
      [
        'CPF with invalid check digit',
        {
          nome_completo: 'Maria Silva',
          tipo_documento: 'cpf',
          numero_documento: '52998224726',
        },
      ],
      [
        'data_nascimento in the future',
        { nome_completo: 'Maria Silva', data_nascimento: '2999-01-01' },
      ],
      [
        'data_nascimento not YYYY-MM-DD',
        { nome_completo: 'Maria Silva', data_nascimento: '20/05/1990' },
      ],
      ['invalid email', { nome_completo: 'Maria Silva', email: 'maria@' }],
      [
        'estado with more than 2 letters',
        {
          nome_completo: 'Maria Silva',
          endereco: { ...address, estado: 'São Paulo' },
        },
      ],
    ])('returns 400 when %s and creates nothing', async (_case, payload) => {
      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload,
      })

      expect(res.statusCode).toBe(400)
      const list = await guestRepo.list(HOTEL_ID, { pagina: 1, limite: 50 })
      expect(list.meta.total).toBe(0)
    })

    it('returns 409 for a document already registered in the same hotel', async () => {
      await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
        tipo_documento: 'cpf',
        numero_documento: VALID_CPF,
      })

      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: {
          nome_completo: 'Outra Maria',
          tipo_documento: 'cpf',
          numero_documento: '529.982.247-25',
        },
      })

      expect(res.statusCode).toBe(409)
      expect(res.json()).toEqual({
        message: 'Já existe hóspede com este documento.',
      })
    })

    it('returns 201 for a document registered only in another hotel', async () => {
      await guestRepo.create(HOTEL_B_ID, {
        nome_completo: 'Maria Outro Hotel',
        tipo_documento: 'cpf',
        numero_documento: VALID_CPF,
      })

      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: {
          nome_completo: 'Maria Silva',
          tipo_documento: 'cpf',
          numero_documento: VALID_CPF,
        },
      })

      expect(res.statusCode).toBe(201)
    })
  })

  describe('phone and CEP normalization (CA24)', () => {
    it('stores a formatted Brazilian phone and CEP with digits only on POST', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: {
          nome_completo: 'Maria Silva',
          telefone: '(37) 99999-0000',
          endereco: { ...address, cep: '35500-000', pais_residencia: null },
        },
      })

      expect(res.statusCode).toBe(201)
      expect(res.json().telefone).toBe('37999990000')
      expect(res.json().endereco.cep).toBe('35500000')
      const stored = await guestRepo.find_by_id(HOTEL_ID, res.json().id)
      expect(stored?.telefone).toBe('37999990000')
      const stored_address = await addressRepo.find_by_guest_id(
        HOTEL_ID,
        res.json().id
      )
      expect(stored_address?.cep).toBe('35500000')
    })

    it('stores an international phone as + and digits', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: { nome_completo: 'John Smith', telefone: '+1 (415) 555-0100' },
      })

      expect(res.statusCode).toBe(201)
      expect(res.json().telefone).toBe('+14155550100')
    })

    it('keeps a foreign postal code as typed, only trimmed', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: {
          nome_completo: 'João Lisboa',
          endereco: {
            ...address,
            cep: ' 1000-001 ',
            pais_residencia: 'Portugal',
            estrangeiro: true,
          },
        },
      })

      expect(res.statusCode).toBe(201)
      expect(res.json().endereco.cep).toBe('1000-001')
    })

    it('normalizes phone and CEP on PUT', async () => {
      const guest = await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
      })

      const res = await app.inject({
        method: 'PUT',
        url: `/guests/${guest.id}`,
        cookies: { token },
        payload: {
          nome_completo: 'Maria Silva',
          telefone: '(37) 3222-1111',
          endereco: { ...address, cep: '35500-000', pais_residencia: 'Brasil' },
        },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().telefone).toBe('3732221111')
      expect(res.json().endereco.cep).toBe('35500000')
    })

    it.each([
      ['a Brazilian phone with 9 digits', { telefone: '(37) 9999-999' }],
      ['an international phone with 7 digits', { telefone: '+1234567' }],
      [
        'an international phone with 16 digits',
        { telefone: '+1234567890123456' },
      ],
      [
        'a Brazilian CEP with 7 digits',
        {
          endereco: { ...address, cep: '3550-000', pais_residencia: 'Brasil' },
        },
      ],
      [
        'a foreign postal code with 11 characters',
        {
          endereco: {
            ...address,
            cep: 'SW1A 1AA 12',
            pais_residencia: 'Reino Unido',
            estrangeiro: true,
          },
        },
      ],
    ])('returns 400 on POST for %s and creates nothing', async (_case, extra) => {
      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: { nome_completo: 'Maria Silva', ...extra },
      })

      expect(res.statusCode).toBe(400)
      const list = await guestRepo.list(HOTEL_ID, { pagina: 1, limite: 50 })
      expect(list.meta.total).toBe(0)
    })

    it('returns 400 on PUT for an invalid Brazilian phone and keeps the guest', async () => {
      const guest = await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
        telefone: '37999990000',
      })

      const res = await app.inject({
        method: 'PUT',
        url: `/guests/${guest.id}`,
        cookies: { token },
        payload: { nome_completo: 'Maria Silva', telefone: '379999' },
      })

      expect(res.statusCode).toBe(400)
      expect((await guestRepo.find_by_id(HOTEL_ID, guest.id))?.telefone).toBe(
        '37999990000'
      )
    })
  })

  describe('address estrangeiro and cmun (CEP lookup)', () => {
    const looked_up = {
      ...address,
      logradouro: 'Avenida Paulista',
      bairro: 'Bela Vista',
      cep: '01310930',
      estrangeiro: false,
      cmun: '3550308',
    }

    it('saves estrangeiro and cmun on POST and returns them on GET (CA01, CA12)', async () => {
      const created = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: { nome_completo: 'Maria Silva', endereco: looked_up },
      })

      expect(created.statusCode).toBe(201)
      expect(created.json().endereco).toMatchObject({
        cep: '01310930',
        estrangeiro: false,
        cmun: '3550308',
      })

      const fetched = await app.inject({
        method: 'GET',
        url: `/guests/${created.json().id}`,
        cookies: { token },
      })

      expect(fetched.statusCode).toBe(200)
      expect(fetched.json().endereco).toMatchObject({
        estrangeiro: false,
        cmun: '3550308',
      })
    })

    it('defaults estrangeiro to false and cmun to null when the body omits them', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: { nome_completo: 'Maria Silva', endereco: address },
      })

      expect(res.statusCode).toBe(201)
      expect(res.json().endereco).toMatchObject({
        estrangeiro: false,
        cmun: null,
      })
    })

    it('keeps a foreign postal code and stores cmun as null when estrangeiro is true (CA03, CA11)', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: {
          nome_completo: 'John Smith',
          endereco: {
            ...address,
            cep: 'SW1A 1AA',
            pais_residencia: 'Reino Unido',
            estrangeiro: true,
            cmun: '3550308',
          },
        },
      })

      expect(res.statusCode).toBe(201)
      expect(res.json().endereco).toMatchObject({
        cep: 'SW1A 1AA',
        estrangeiro: true,
        cmun: null,
      })
      const stored = await addressRepo.find_by_guest_id(HOTEL_ID, res.json().id)
      expect(stored?.cmun).toBeNull()
    })

    it('uses the flag and not the country: a Brazilian-country address with estrangeiro keeps the code', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: {
          nome_completo: 'Maria Silva',
          endereco: {
            ...address,
            cep: 'ABC 123',
            pais_residencia: 'Brasil',
            estrangeiro: true,
          },
        },
      })

      expect(res.statusCode).toBe(201)
      expect(res.json().endereco.cep).toBe('ABC 123')
    })

    it.each([
      [
        'estrangeiro false and a CEP without 8 digits',
        { ...looked_up, cep: '0131093' },
      ],
      [
        'estrangeiro false and a foreign-country CEP that is not 8 digits',
        { ...looked_up, cep: '1000-001', pais_residencia: 'Portugal' },
      ],
      [
        'estrangeiro true and more than 10 characters',
        { ...looked_up, cep: 'SW1A 1AA 12', estrangeiro: true, cmun: null },
      ],
      ['a cmun with 6 digits', { ...looked_up, cmun: '355030' }],
      ['a cmun with letters', { ...looked_up, cmun: '35503O8' }],
    ])('returns 400 on POST for %s and creates nothing (CA11)', async (_case, endereco) => {
      const res = await app.inject({
        method: 'POST',
        url: '/guests',
        cookies: { token },
        payload: { nome_completo: 'Maria Silva', endereco },
      })

      expect(res.statusCode).toBe(400)
      const list = await guestRepo.list(HOTEL_ID, { pagina: 1, limite: 50 })
      expect(list.meta.total).toBe(0)
    })

    it('updates estrangeiro and cmun on PUT', async () => {
      const guest = await seed_guest(HOTEL_ID, 'Maria Silva', address)

      const res = await app.inject({
        method: 'PUT',
        url: `/guests/${guest.id}`,
        cookies: { token },
        payload: { nome_completo: 'Maria Silva', endereco: looked_up },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().endereco).toMatchObject({
        cep: '01310930',
        estrangeiro: false,
        cmun: '3550308',
      })
      const stored = await addressRepo.find_by_guest_id(HOTEL_ID, guest.id)
      expect(stored?.cmun).toBe('3550308')
    })

    it('returns 404 on PUT for another hotel guest and keeps its estrangeiro and cmun (CA15)', async () => {
      const other = await seed_guest(HOTEL_B_ID, 'Maria Outro Hotel', looked_up)

      const res = await app.inject({
        method: 'PUT',
        url: `/guests/${other.id}`,
        cookies: { token },
        payload: {
          nome_completo: 'Invasor',
          endereco: { ...looked_up, cep: 'XYZ', estrangeiro: true },
        },
      })

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual(NOT_FOUND)
      const stored = await addressRepo.find_by_guest_id(HOTEL_B_ID, other.id)
      expect(stored).toMatchObject({
        cep: '01310930',
        estrangeiro: false,
        cmun: '3550308',
      })
    })

    it('returns 404 on GET for another hotel guest without exposing its address (CA15)', async () => {
      const other = await seed_guest(HOTEL_B_ID, 'Maria Outro Hotel', looked_up)

      const res = await app.inject({
        method: 'GET',
        url: `/guests/${other.id}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual(NOT_FOUND)
    })
  })

  describe('PUT /guests/:id', () => {
    it('updates the guest and returns 200', async () => {
      const guest = await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
      })

      const res = await app.inject({
        method: 'PUT',
        url: `/guests/${guest.id}`,
        cookies: { token },
        payload: {
          nome_completo: 'Maria Silva Santos',
          telefone: '11999990001',
        },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json()).toMatchObject({
        id: guest.id,
        nome_completo: 'Maria Silva Santos',
        telefone: '11999990001',
      })
    })

    it('removes the address when endereco is null', async () => {
      const guest = await seed_guest(HOTEL_ID, 'Maria Silva', address)

      const res = await app.inject({
        method: 'PUT',
        url: `/guests/${guest.id}`,
        cookies: { token },
        payload: { nome_completo: 'Maria Silva', endereco: null },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().endereco).toBeNull()
      expect(await addressRepo.find_by_guest_id(HOTEL_ID, guest.id)).toBeNull()
    })

    it('creates the address when sent as an object', async () => {
      const guest = await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
      })

      const res = await app.inject({
        method: 'PUT',
        url: `/guests/${guest.id}`,
        cookies: { token },
        payload: { nome_completo: 'Maria Silva', endereco: address },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().endereco).toMatchObject(address)
    })

    it('returns 404 for a guest of another hotel and keeps it unchanged', async () => {
      const other = await guestRepo.create(HOTEL_B_ID, {
        nome_completo: 'Maria Outro Hotel',
      })

      const res = await app.inject({
        method: 'PUT',
        url: `/guests/${other.id}`,
        cookies: { token },
        payload: { nome_completo: 'Invasor' },
      })

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual(NOT_FOUND)
      expect(
        (await guestRepo.find_by_id(HOTEL_B_ID, other.id))?.nome_completo
      ).toBe('Maria Outro Hotel')
    })

    it('returns 404 for an unknown guest', async () => {
      const res = await app.inject({
        method: 'PUT',
        url: `/guests/${UNKNOWN_ID}`,
        cookies: { token },
        payload: { nome_completo: 'Ninguém Aqui' },
      })

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual(NOT_FOUND)
    })

    it('returns 400 for an invalid body', async () => {
      const guest = await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
      })

      const res = await app.inject({
        method: 'PUT',
        url: `/guests/${guest.id}`,
        cookies: { token },
        payload: { nome_completo: '' },
      })

      expect(res.statusCode).toBe(400)
    })

    it('returns 409 when the document belongs to another guest of the hotel', async () => {
      await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
        tipo_documento: 'cpf',
        numero_documento: VALID_CPF,
      })
      const ana = await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Ana Souza',
      })

      const res = await app.inject({
        method: 'PUT',
        url: `/guests/${ana.id}`,
        cookies: { token },
        payload: {
          nome_completo: 'Ana Souza',
          tipo_documento: 'cpf',
          numero_documento: VALID_CPF,
        },
      })

      expect(res.statusCode).toBe(409)
      expect(res.json()).toEqual({
        message: 'Já existe hóspede com este documento.',
      })
    })

    it('returns 200 when keeping its own document', async () => {
      const maria = await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
        tipo_documento: 'cpf',
        numero_documento: VALID_CPF,
      })

      const res = await app.inject({
        method: 'PUT',
        url: `/guests/${maria.id}`,
        cookies: { token },
        payload: {
          nome_completo: 'Maria Silva Santos',
          tipo_documento: 'cpf',
          numero_documento: VALID_CPF,
        },
      })

      expect(res.statusCode).toBe(200)
    })
  })

  describe('DELETE /guests/:id', () => {
    it('deletes a guest without links and returns 204', async () => {
      const guest = await seed_guest(HOTEL_ID, 'Maria Silva', address)

      const res = await app.inject({
        method: 'DELETE',
        url: `/guests/${guest.id}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(204)
      expect(await guestRepo.find_by_id(HOTEL_ID, guest.id)).toBeNull()
    })

    it('returns 409 with the link count when the guest has reservations', async () => {
      const guest = await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
      })
      guestRepo.set_reservation_links(guest.id, 3)

      const res = await app.inject({
        method: 'DELETE',
        url: `/guests/${guest.id}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(409)
      expect(res.json()).toEqual({
        message: 'Hóspede vinculado a 3 reserva(s); não pode ser excluído.',
      })
      expect(await guestRepo.find_by_id(HOTEL_ID, guest.id)).not.toBeNull()
    })

    it('returns 409 with the quote count when the guest is linked to quotes (CA12)', async () => {
      const guest = await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
      })
      guestRepo.set_quote_links(guest.id, 2)

      const res = await app.inject({
        method: 'DELETE',
        url: `/guests/${guest.id}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(409)
      expect(res.json()).toEqual({
        message: 'Hóspede vinculado a 2 orçamento(s); não pode ser excluído.',
      })
      expect(await guestRepo.find_by_id(HOTEL_ID, guest.id)).not.toBeNull()
    })

    it('reports reservation links first when linked to reservations and quotes', async () => {
      const guest = await guestRepo.create(HOTEL_ID, {
        nome_completo: 'Maria Silva',
      })
      guestRepo.set_reservation_links(guest.id, 1)
      guestRepo.set_quote_links(guest.id, 2)

      const res = await app.inject({
        method: 'DELETE',
        url: `/guests/${guest.id}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(409)
      expect(res.json()).toEqual({
        message: 'Hóspede vinculado a 1 reserva(s); não pode ser excluído.',
      })
    })

    it('returns 404 for a guest of another hotel and keeps it', async () => {
      const other = await guestRepo.create(HOTEL_B_ID, {
        nome_completo: 'Maria Outro Hotel',
      })

      const res = await app.inject({
        method: 'DELETE',
        url: `/guests/${other.id}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual(NOT_FOUND)
      expect(await guestRepo.find_by_id(HOTEL_B_ID, other.id)).not.toBeNull()
    })

    it('returns 404 for an unknown guest', async () => {
      const res = await app.inject({
        method: 'DELETE',
        url: `/guests/${UNKNOWN_ID}`,
        cookies: { token },
      })

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual(NOT_FOUND)
    })
  })
})
