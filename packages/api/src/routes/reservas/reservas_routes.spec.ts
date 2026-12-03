import fastifyCookie from '@fastify/cookie'
import { fastifyJwt } from '@fastify/jwt'
import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { User } from '@/core/entities/user'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { InMemoryHotelConfiguracaoRepository } from '@/core/repositories/hotels/in-memory/in_memory_hotel_configuracao_repository'
import { InMemoryParceiroComercialRepository } from '@/core/repositories/parceiros_comerciais/in-memory/in_memory_parceiro_comercial_repository'
import { InMemoryQuartoRepository } from '@/core/repositories/quartos/in-memory/in_memory_quarto_repository'
import { InMemoryRegimeAlimentacaoRepository } from '@/core/repositories/regimes_alimentacao/in-memory/in_memory_regime_alimentacao_repository'
import {
  InMemoryReservaHospedeRepository,
  InMemoryReservaRepository,
} from '@/core/repositories/reservas/in-memory/in_memory_reserva_repository'
import { InMemoryTarifarioRepository } from '@/core/repositories/tarifarios/in-memory/in_memory_tarifario_repository'
import { InMemoryUserRepository } from '@/core/repositories/users/in-memory/in_memory_user_repository'
import authPlugin from '@/plugins/auth_plugin'
import { reservas_routes } from './reservas_routes'

const HOTEL_ID = 'hotel-res-123'
const TEST_SECRET = 'test-jwt-secret-reservas'

let reservas_repo: InMemoryReservaRepository
let hospedes_repo: InMemoryReservaHospedeRepository
let guests_repo: InMemoryGuestRepository
let guest_addresses: InMemoryGuestAddressRepository
let quartos_repo: InMemoryQuartoRepository
let regimes_repo: InMemoryRegimeAlimentacaoRepository
let tarifarios_repo: InMemoryTarifarioRepository
let parceiros_repo: InMemoryParceiroComercialRepository
let config_repo: InMemoryHotelConfiguracaoRepository
let group_repo: InMemoryGroupRepository
let user_repo: InMemoryUserRepository

vi.mock('@/lib/prisma', () => ({ db: {} }))

vi.mock(
  '@/core/repositories/guests/implementation/postgres_guest_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresGuestRepository: vi.fn(function () {
      return guests_repo
    }),
  })
)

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
  '@/core/repositories/reservas/implementation/postgres_reserva_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresReservaRepository: vi.fn(function () {
      return reservas_repo
    }),
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresReservaHospedeRepository: vi.fn(function () {
      return hospedes_repo
    }),
  })
)

vi.mock(
  '@/core/repositories/quartos/implementation/postgres_quarto_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresQuartoRepository: vi.fn(function () {
      return quartos_repo
    }),
  })
)

vi.mock(
  '@/core/repositories/regimes_alimentacao/implementation/postgres_regime_alimentacao_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresRegimeAlimentacaoRepository: vi.fn(function () {
      return regimes_repo
    }),
  })
)

vi.mock(
  '@/core/repositories/tarifarios/implementation/postgres_tarifario_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresTarifarioRepository: vi.fn(function () {
      return tarifarios_repo
    }),
  })
)

vi.mock(
  '@/core/repositories/parceiros_comerciais/implementation/postgres_parceiro_comercial_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresParceiroComercialRepository: vi.fn(function () {
      return parceiros_repo
    }),
  })
)

vi.mock(
  '@/core/repositories/hotels/implementation/postgres_hotel_configuracao_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresHotelConfiguracaoRepository: vi.fn(function () {
      return config_repo
    }),
  })
)

vi.mock(
  '@/core/repositories/groups/implementation/postgres_group_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresGroupRepository: vi.fn(function () {
      return group_repo
    }),
  })
)

vi.mock(
  '@/core/repositories/users/implementation/postgres_user_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresUserRepository: vi.fn(function () {
      return user_repo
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
  await app.register(reservas_routes)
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

describe('Reservas Routes', () => {
  let app: FastifyInstance

  beforeEach(async () => {
    guests_repo = new InMemoryGuestRepository()
    guest_addresses = new InMemoryGuestAddressRepository()
    hospedes_repo = new InMemoryReservaHospedeRepository(
      guest_addresses,
      guests_repo
    )
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    quartos_repo = new InMemoryQuartoRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()
    parceiros_repo = new InMemoryParceiroComercialRepository()

    app = await build_app()
  })

  it('POST /reservas cria reserva com sucesso e calcula valor congelado', async () => {
    const token = make_token(app, HOTEL_ID)

    const regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })

    const quarto = await quartos_repo.create({
      hotel_id: HOTEL_ID,
      categoria_id: 'cat-master',
      identificacao: '201',
      limite_hospedes: 4,
      camas: [{ tipo: 'casal', quantidade: 2 }],
    })

    await tarifarios_repo.create({
      hotel_id: HOTEL_ID,
      categoria_quarto_ids: ['cat-master'],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifário Master',
      valor_diaria: '300.00',
      datas: ['2026-12-10', '2026-12-11'],
      ativo: true,
    })

    const response = await app.inject({
      method: 'POST',
      url: '/reservas',
      cookies: { token },
      payload: {
        titular_nome: 'Mariana Costa',
        titular_telefone: '11988887777',
        quarto_id: quarto.id,
        regime_alimentacao_id: regime.id,
        check_in: '2026-12-10',
        check_out: '2026-12-12',
        quantidade_adultos: 2,
        quantidade_criancas: 1,
      },
    })

    expect(response.statusCode).toBe(201)
    const body = response.json()
    expect(body.id).toBeDefined()
    expect(body.codigo).toBe('FR-000001')
    expect(body.valor_total).toBe('600.00')
    expect(body.hospedes).toHaveLength(3)
    expect(body.status).toBe('a_confirmar')
  })

  it('payloads de reserva incluem orcamento_id null para reserva criada via POST /reservas', async () => {
    const token = make_token(app, HOTEL_ID)
    const regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })
    const quarto = await quartos_repo.create({
      hotel_id: HOTEL_ID,
      categoria_id: 'cat-master',
      identificacao: '301',
      limite_hospedes: 2,
      camas: [{ tipo: 'casal', quantidade: 1 }],
    })
    await tarifarios_repo.create({
      hotel_id: HOTEL_ID,
      categoria_quarto_ids: ['cat-master'],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifário Master',
      valor_diaria: '300.00',
      datas: ['2026-12-10', '2026-12-11'],
      ativo: true,
    })

    const criada = await app.inject({
      method: 'POST',
      url: '/reservas',
      cookies: { token },
      payload: {
        titular_nome: 'Mariana Costa',
        quarto_id: quarto.id,
        regime_alimentacao_id: regime.id,
        check_in: '2026-12-10',
        check_out: '2026-12-12',
        quantidade_adultos: 2,
      },
    })
    const detalhe = await app.inject({
      method: 'GET',
      url: `/reservas/${criada.json().id}`,
      cookies: { token },
    })
    const lista = await app.inject({
      method: 'GET',
      url: '/reservas',
      cookies: { token },
    })

    expect(criada.statusCode).toBe(201)
    expect(criada.json().orcamento_id).toBeNull()
    expect(detalhe.json().orcamento_id).toBeNull()
    expect(lista.json().data[0].orcamento_id).toBeNull()
  })

  it('GET /reservas/disponibilidade lista suítes livres com valor total para o período', async () => {
    const token = make_token(app, HOTEL_ID)

    const regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })

    await quartos_repo.create({
      hotel_id: HOTEL_ID,
      categoria_id: 'cat-master',
      identificacao: '201',
      limite_hospedes: 3,
      camas: [{ tipo: 'casal', quantidade: 1 }],
    })

    await tarifarios_repo.create({
      hotel_id: HOTEL_ID,
      categoria_quarto_ids: ['cat-master'],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifa',
      valor_diaria: '200.00',
      datas: ['2026-12-10'],
      ativo: true,
    })

    const response = await app.inject({
      method: 'GET',
      url: `/reservas/disponibilidade?check_in=2026-12-10&check_out=2026-12-11&regime_alimentacao_id=${regime.id}&pessoas=2`,
      cookies: { token },
    })

    expect(response.statusCode).toBe(200)
    const list = response.json()
    expect(list).toHaveLength(1)
    expect(list[0].identificacao).toBe('201')
    expect(list[0].valor_total).toBe('200.00')
  })

  it('GET /reservas/disponibilidade filtra por parceiro comercial exibindo apenas tarifas acordadas', async () => {
    const token = make_token(app, HOTEL_ID)

    const parceiro = await parceiros_repo.create({
      hotel_id: HOTEL_ID,
      tipo_parceiro: 'agencia_viagens',
      tipo_pessoa: 'PJ',
      razao_social: 'Agência Corporativa S.A.',
      documento: '11222333000181',
      modelo_tarifario: 'comissionada',
      politica_faturamento: 'faturado',
      status: 'ativo',
    })

    const regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })

    await quartos_repo.create({
      hotel_id: HOTEL_ID,
      categoria_id: 'cat-corp',
      identificacao: '301',
      limite_hospedes: 2,
      camas: [{ tipo: 'casal', quantidade: 1 }],
    })

    // Cadastra tarifa exclusiva para o parceiro
    await tarifarios_repo.create({
      hotel_id: HOTEL_ID,
      parceiro_id: parceiro.id,
      categoria_quarto_ids: ['cat-corp'],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifa Corporativa Especial',
      valor_diaria: '175.00',
      datas: ['2026-12-10'],
      ativo: true,
    })

    const response = await app.inject({
      method: 'GET',
      url: `/reservas/disponibilidade?check_in=2026-12-10&check_out=2026-12-11&regime_alimentacao_id=${regime.id}&pessoas=2&parceiro_id=${parceiro.id}`,
      cookies: { token },
    })

    expect(response.statusCode).toBe(200)
    const list = response.json()
    expect(list).toHaveLength(1)
    expect(list[0].identificacao).toBe('301')
    expect(list[0].valor_total).toBe('175.00')
  })

  describe('GET /reservas/disponibilidade com ignorar_reserva_id', () => {
    const OTHER_HOTEL_ID = 'hotel-res-outro-disp'

    async function seed_cenario(hotel_id: string) {
      const regime = await regimes_repo.create({
        hotel_id,
        titulo: 'Café da Manhã',
        cor_pulseira: '#22c55e',
        ativo: true,
      })
      const quartos = []
      for (const identificacao of ['103', '102', '101']) {
        quartos.push(
          await quartos_repo.create({
            hotel_id,
            categoria_id: 'cat-suite',
            identificacao,
            limite_hospedes: 2,
            camas: [{ tipo: 'casal', quantidade: 1 }],
          })
        )
      }
      await tarifarios_repo.create({
        hotel_id,
        categoria_quarto_ids: ['cat-suite'],
        regime_alimentacao_id: regime.id,
        nome: 'Tarifa Suíte',
        valor_diaria: '200.00',
        datas: ['2026-12-10', '2026-12-11'],
        ativo: true,
      })
      const [, quarto_102] = quartos // seeded as 103, 102, 101
      const reserva = await reservas_repo.create({
        hotel_id,
        codigo: `RES-${hotel_id}`,
        titular_nome: 'Titular Atual',
        quarto_id: quarto_102.id,
        regime_alimentacao_id: regime.id,
        check_in: '2026-12-10',
        check_out: '2026-12-12',
        quantidade_adultos: 2,
        valor_total: '400.00',
        detalhamento_diarias: [],
        token_fnrh: `token-${hotel_id}-1234567890abcdef`,
      })
      return { regime, reserva }
    }

    function disponibilidade_url(regime_id: string, ignorar?: string) {
      const base = `/reservas/disponibilidade?check_in=2026-12-10&check_out=2026-12-12&regime_alimentacao_id=${regime_id}&pessoas=2`
      return ignorar ? `${base}&ignorar_reserva_id=${ignorar}` : base
    }

    it('retorna o quarto da reserva editada na ordem natural 101, 102, 103', async () => {
      const token = make_token(app, HOTEL_ID)
      const { regime, reserva } = await seed_cenario(HOTEL_ID)

      const response = await app.inject({
        method: 'GET',
        url: disponibilidade_url(regime.id, reserva.id),
        cookies: { token },
      })

      expect(response.statusCode).toBe(200)
      expect(
        response.json().map((q: { identificacao: string }) => q.identificacao)
      ).toEqual(['101', '102', '103'])
    })

    it('sem ignorar_reserva_id mantém o quarto ocupado fora da lista', async () => {
      const token = make_token(app, HOTEL_ID)
      const { regime } = await seed_cenario(HOTEL_ID)

      const response = await app.inject({
        method: 'GET',
        url: disponibilidade_url(regime.id),
        cookies: { token },
      })

      expect(response.statusCode).toBe(200)
      expect(
        response.json().map((q: { identificacao: string }) => q.identificacao)
      ).toEqual(['101', '103'])
    })

    it('rejeita ignorar_reserva_id que não é UUID com 400', async () => {
      const token = make_token(app, HOTEL_ID)
      const { regime } = await seed_cenario(HOTEL_ID)

      const response = await app.inject({
        method: 'GET',
        url: disponibilidade_url(regime.id, 'nao-e-uuid'),
        cookies: { token },
      })

      expect(response.statusCode).toBe(400)
    })

    it('ignorar reserva de outro hotel não libera nem expõe quartos alheios', async () => {
      const token = make_token(app, HOTEL_ID)
      const { regime } = await seed_cenario(HOTEL_ID)
      const { reserva: reserva_outro_hotel } =
        await seed_cenario(OTHER_HOTEL_ID)

      const response = await app.inject({
        method: 'GET',
        url: disponibilidade_url(regime.id, reserva_outro_hotel.id),
        cookies: { token },
      })

      expect(response.statusCode).toBe(200)
      const list = response.json()
      expect(
        list.map((q: { identificacao: string }) => q.identificacao)
      ).toEqual(['101', '103'])
      const ids_outro_hotel = (
        await quartos_repo.list(OTHER_HOTEL_ID, { pagina: 1, limite: 100 })
      ).data.map(q => q.id)
      expect(
        list.some((q: { quarto_id: string }) =>
          ids_outro_hotel.includes(q.quarto_id)
        )
      ).toBe(false)
    })
  })

  it('GET /reservas lista reservas do hotel com paginação e filtros', async () => {
    const token = make_token(app, HOTEL_ID)

    await reservas_repo.create({
      hotel_id: HOTEL_ID,
      codigo: 'RES-000001',
      titular_nome: 'Joao Silva',
      quarto_id: 'q1',
      regime_alimentacao_id: 'r1',
      check_in: '2026-12-10',
      check_out: '2026-12-12',
      quantidade_adultos: 2,
      valor_total: '400.00',
      detalhamento_diarias: [],
      token_fnrh: 'token-1234567890abcdef12345678',
    })

    const response = await app.inject({
      method: 'GET',
      url: '/reservas',
      cookies: { token },
    })

    expect(response.statusCode).toBe(200)
    const body = response.json()
    expect(body.data).toHaveLength(1)
    expect(body.data[0].titular_nome).toBe('Joao Silva')
  })

  describe('GET /reservas com período de check-in', () => {
    const OTHER_HOTEL_ID = 'hotel-res-outro-periodo'

    async function criar_reserva(
      hotel_id: string,
      codigo: string,
      check_in: string
    ) {
      await reservas_repo.create({
        hotel_id,
        codigo,
        titular_nome: `Titular ${codigo}`,
        quarto_id: 'q1',
        regime_alimentacao_id: 'r1',
        check_in,
        check_out: '2027-01-10',
        quantidade_adultos: 1,
        valor_total: '100.00',
        detalhamento_diarias: [],
        token_fnrh: `token-${codigo}-1234567890abcdef`,
      })
    }

    beforeEach(async () => {
      await criar_reserva(HOTEL_ID, 'P-1031', '2026-10-31')
      await criar_reserva(HOTEL_ID, 'P-1101', '2026-11-01')
      await criar_reserva(HOTEL_ID, 'P-1130', '2026-11-30')
      await criar_reserva(HOTEL_ID, 'P-1201', '2026-12-01')
      await criar_reserva(OTHER_HOTEL_ID, 'B-1101', '2026-11-01')
      await criar_reserva(OTHER_HOTEL_ID, 'B-1110', '2026-11-10')
    })

    it('filtra com limites inclusivos e total coerente', async () => {
      const token = make_token(app, HOTEL_ID)

      const response = await app.inject({
        method: 'GET',
        url: '/reservas?check_in_de=2026-11-01&check_in_ate=2026-11-30',
        cookies: { token },
      })

      expect(response.statusCode).toBe(200)
      const body = response.json()
      expect(body.data.map((r: { codigo: string }) => r.codigo).sort()).toEqual(
        ['P-1101', 'P-1130']
      )
      expect(body.meta.total).toBe(2)
    })

    it('retorna lista vazia quando check_in_de é posterior a check_in_ate', async () => {
      const token = make_token(app, HOTEL_ID)

      const response = await app.inject({
        method: 'GET',
        url: '/reservas?check_in_de=2026-12-01&check_in_ate=2026-11-01',
        cookies: { token },
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().data).toEqual([])
      expect(response.json().meta.total).toBe(0)
    })

    it('rejeita check_in_de com formato inválido com 400', async () => {
      const token = make_token(app, HOTEL_ID)

      const response = await app.inject({
        method: 'GET',
        url: '/reservas?check_in_de=2026/12/01',
        cookies: { token },
      })

      expect(response.statusCode).toBe(400)
    })

    it('rejeita check_in_ate com formato inválido com 400', async () => {
      const token = make_token(app, HOTEL_ID)

      const response = await app.inject({
        method: 'GET',
        url: '/reservas?check_in_ate=abc',
        cookies: { token },
      })

      expect(response.statusCode).toBe(400)
    })

    it('retorna 401 sem token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/reservas?check_in_de=2026-11-01&check_in_ate=2026-11-30',
      })

      expect(response.statusCode).toBe(401)
    })

    it('isola hotéis: o mesmo período nunca retorna reservas de outro hotel', async () => {
      const token_a = make_token(app, HOTEL_ID)
      const token_b = make_token(app, OTHER_HOTEL_ID)
      const url = '/reservas?check_in_de=2026-11-01&check_in_ate=2026-11-30'

      const res_a = await app.inject({
        method: 'GET',
        url,
        cookies: { token: token_a },
      })
      const res_b = await app.inject({
        method: 'GET',
        url,
        cookies: { token: token_b },
      })

      const codigos_a = res_a
        .json()
        .data.map((r: { codigo: string }) => r.codigo)
      const codigos_b = res_b
        .json()
        .data.map((r: { codigo: string }) => r.codigo)
      expect(codigos_a.some((c: string) => c.startsWith('B-'))).toBe(false)
      expect(codigos_b.sort()).toEqual(['B-1101', 'B-1110'])
    })
  })

  describe('PATCH /reservas/:id/status', () => {
    const OTHER_HOTEL_ID = 'hotel-res-outro'

    async function criar_reserva(
      hotel_id: string,
      status: 'a_confirmar' | 'confirmada' | 'cancelada'
    ) {
      return reservas_repo.create({
        hotel_id,
        codigo: 'RES-0101',
        titular_nome: 'Ana Souza',
        quarto_id: 'q1',
        regime_alimentacao_id: 'r1',
        check_in: '2026-12-02',
        check_out: '2026-12-04',
        quantidade_adultos: 2,
        valor_total: '1500.00',
        detalhamento_diarias: [],
        token_fnrh: 'token-1234567890abcdef12345678',
        status,
      })
    }

    it('retorna 200 ao mudar confirmada para check_in', async () => {
      const token = make_token(app, HOTEL_ID)
      const reserva = await criar_reserva(HOTEL_ID, 'confirmada')

      const response = await app.inject({
        method: 'PATCH',
        url: `/reservas/${reserva.id}/status`,
        cookies: { token },
        payload: { status: 'check_in' },
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().status).toBe('check_in')
    })

    it('retorna 422 ao tentar check_in de reserva cancelada', async () => {
      const token = make_token(app, HOTEL_ID)
      const reserva = await criar_reserva(HOTEL_ID, 'cancelada')

      const response = await app.inject({
        method: 'PATCH',
        url: `/reservas/${reserva.id}/status`,
        cookies: { token },
        payload: { status: 'check_in' },
      })

      expect(response.statusCode).toBe(422)
      expect(response.json().message).toBeDefined()
    })

    it('retorna 404 para reserva de outro hotel e não altera os dados', async () => {
      const token_b = make_token(app, OTHER_HOTEL_ID)
      const reserva = await criar_reserva(HOTEL_ID, 'confirmada')

      const response = await app.inject({
        method: 'PATCH',
        url: `/reservas/${reserva.id}/status`,
        cookies: { token: token_b },
        payload: { status: 'check_in' },
      })

      expect(response.statusCode).toBe(404)
      expect(response.json().message).toBeDefined()
      const atual = await reservas_repo.find_by_id(reserva.id, HOTEL_ID)
      expect(atual?.status).toBe('confirmada')
      expect(reservas_repo.historico).toHaveLength(0)
    })

    it('retorna 401 sem token', async () => {
      const reserva = await criar_reserva(HOTEL_ID, 'confirmada')

      const response = await app.inject({
        method: 'PATCH',
        url: `/reservas/${reserva.id}/status`,
        payload: { status: 'check_in' },
      })

      expect(response.statusCode).toBe(401)
    })

    it('retorna 400 com status inválido', async () => {
      const token = make_token(app, HOTEL_ID)
      const reserva = await criar_reserva(HOTEL_ID, 'confirmada')

      const response = await app.inject({
        method: 'PATCH',
        url: `/reservas/${reserva.id}/status`,
        cookies: { token },
        payload: { status: 'inexistente' },
      })

      expect(response.statusCode).toBe(400)
    })

    describe('instantes de check-in e check-out realizados', () => {
      const CHECK_IN_AT = '2026-11-28T14:05:00.000Z'
      const CHECK_OUT_AT = '2026-11-30T11:40:00.000Z'

      function patch_status(reserva_id: string, status: string, token: string) {
        return app.inject({
          method: 'PATCH',
          url: `/reservas/${reserva_id}/status`,
          cookies: { token },
          payload: { status },
        })
      }

      beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(CHECK_IN_AT))
      })

      afterEach(() => {
        vi.useRealTimers()
      })

      it('devolve check_in_realizado_em com o instante atual e check_out_realizado_em null no check-in (CA01)', async () => {
        const token = make_token(app, HOTEL_ID)
        const reserva = await criar_reserva(HOTEL_ID, 'confirmada')

        const response = await patch_status(reserva.id, 'check_in', token)

        expect(response.statusCode).toBe(200)
        expect(response.json()).toMatchObject({
          status: 'check_in',
          check_in_realizado_em: CHECK_IN_AT,
          check_out_realizado_em: null,
        })
      })

      it('devolve check_out_realizado_em no check-out e mantém check_in_realizado_em (CA02)', async () => {
        const token = make_token(app, HOTEL_ID)
        const reserva = await criar_reserva(HOTEL_ID, 'confirmada')
        await patch_status(reserva.id, 'check_in', token)
        vi.setSystemTime(new Date(CHECK_OUT_AT))
        const later_token = make_token(app, HOTEL_ID)

        const response = await patch_status(
          reserva.id,
          'check_out',
          later_token
        )

        expect(response.statusCode).toBe(200)
        expect(response.json()).toMatchObject({
          status: 'check_out',
          check_in_realizado_em: CHECK_IN_AT,
          check_out_realizado_em: CHECK_OUT_AT,
        })
      })

      it('retorna 404 quando o hotel B faz check-in na reserva do hotel A e não grava o instante (CA12)', async () => {
        const token_b = make_token(app, OTHER_HOTEL_ID)
        const reserva = await criar_reserva(HOTEL_ID, 'confirmada')

        const response = await patch_status(reserva.id, 'check_in', token_b)

        expect(response.statusCode).toBe(404)
        const atual = await reservas_repo.find_by_id(reserva.id, HOTEL_ID)
        expect(atual?.status).toBe('confirmada')
        expect(atual?.check_in_realizado_em).toBeNull()
      })
    })
  })
  describe('GET /reservas/:id', () => {
    const OTHER_HOTEL_ID = 'hotel-res-outro'
    const FICHA = {
      nome_completo: 'Ana Souza',
      data_nascimento: '1990-05-07',
      sexo: 'F',
      nacionalidade: 'Brasileira',
      profissao: 'Médica',
      tipo_documento: 'cpf' as const,
      numero_documento: '123.456.789-09',
      logradouro: 'Praça da Sé',
      numero_endereco: '10',
      complemento: 'Apto 2',
      bairro: 'Sé',
      cidade: 'São Paulo',
      estado: 'SP',
      cep: '01001000',
      pais_residencia: 'Brasil',
      telefone: '11999998888',
      email: 'ana@example.com',
      motivo_viagem: 'Lazer',
      meio_transporte: 'Carro',
      responsavel_posicao: 1,
    }

    async function criar_reserva_com_ficha(
      hotel_id: string,
      quantidade_adultos = 1
    ) {
      const reserva = await reservas_repo.create({
        hotel_id,
        codigo: 'RES-0102',
        titular_nome: 'Ana Souza',
        quarto_id: 'q1',
        regime_alimentacao_id: 'r1',
        check_in: '2026-12-01',
        check_out: '2026-12-03',
        quantidade_adultos,
        valor_total: '1500.00',
        detalhamento_diarias: [],
        token_fnrh: 'token-1234567890abcdef12345678',
        status: 'confirmada',
      })
      // Rev. 1: personal data + address live in the guest record; the pivot
      // row only carries the stay data and the ficha status.
      const guest = await guests_repo.create(hotel_id, {
        nome_completo: FICHA.nome_completo,
        data_nascimento: FICHA.data_nascimento,
        sexo: FICHA.sexo,
        nacionalidade: FICHA.nacionalidade,
        profissao: FICHA.profissao,
        tipo_documento: FICHA.tipo_documento,
        numero_documento: FICHA.numero_documento,
        telefone: FICHA.telefone,
        email: FICHA.email,
      })
      await guest_addresses.create(hotel_id, guest.id, {
        logradouro: FICHA.logradouro,
        numero_endereco: FICHA.numero_endereco,
        complemento: FICHA.complemento,
        bairro: FICHA.bairro,
        cidade: FICHA.cidade,
        estado: FICHA.estado,
        cep: FICHA.cep,
        pais_residencia: FICHA.pais_residencia,
        estrangeiro: false,
        cmun: null,
      })
      await hospedes_repo.create({
        hotel_id,
        reserva_id: reserva.id,
        hospede_id: guest.id,
        posicao: 1,
        ficha_status: 'pendente',
        preenchido_por: null,
        preenchido_em: null,
      })
      await hospedes_repo.upsert_ficha(hotel_id, reserva.id, 1, {
        hospede_id: guest.id,
        ficha_status: 'preenchida',
        preenchido_por: 'hotel',
        preenchido_em: new Date('2026-11-20T12:00:00.000Z'),
        motivo_viagem: FICHA.motivo_viagem,
        meio_transporte: FICHA.meio_transporte,
        responsavel_posicao: FICHA.responsavel_posicao,
      })
      return { reserva, guest }
    }

    it('retorna 200 com todos os campos da ficha FNRH dos hóspedes', async () => {
      const token = make_token(app, HOTEL_ID)
      const { reserva, guest } = await criar_reserva_com_ficha(HOTEL_ID)

      const response = await app.inject({
        method: 'GET',
        url: `/reservas/${reserva.id}`,
        cookies: { token },
      })

      expect(response.statusCode).toBe(200)
      const body = response.json()
      expect(body.hospedes).toHaveLength(1)
      expect(body.hospedes[0]).toMatchObject({
        ...FICHA,
        hospede_id: guest.id,
        ficha_status: 'preenchida',
        preenchido_por: 'hotel',
      })
    })

    it('devolve total_hospedes posições, as vazias com id e hospede_id null (Rev. 1, CA22)', async () => {
      const token = make_token(app, HOTEL_ID)
      const { reserva } = await criar_reserva_com_ficha(HOTEL_ID, 3)

      const response = await app.inject({
        method: 'GET',
        url: `/reservas/${reserva.id}`,
        cookies: { token },
      })

      expect(response.statusCode).toBe(200)
      const body = response.json()
      expect(body.total_hospedes).toBe(3)
      expect(body.fichas_preenchidas).toBe(1)
      expect(body.hospedes).toHaveLength(3)
      expect(body.hospedes[1]).toMatchObject({
        posicao: 2,
        id: null,
        hospede_id: null,
        ficha_status: 'pendente',
        preenchido_por: null,
        nome_completo: null,
        endereco_estrangeiro: false,
      })
      expect(body.hospedes[2]).toMatchObject({ posicao: 3, id: null })
    })

    it('retorna 404 para reserva de outro hotel sem vazar dados', async () => {
      const token_b = make_token(app, OTHER_HOTEL_ID)
      const { reserva } = await criar_reserva_com_ficha(HOTEL_ID)

      const response = await app.inject({
        method: 'GET',
        url: `/reservas/${reserva.id}`,
        cookies: { token: token_b },
      })

      expect(response.statusCode).toBe(404)
      expect(response.json().message).toBeDefined()
      expect(response.body).not.toContain('Ana Souza')
      expect(response.body).not.toContain('RES-0102')
    })

    it('retorna 401 sem token', async () => {
      const { reserva } = await criar_reserva_com_ficha(HOTEL_ID)

      const response = await app.inject({
        method: 'GET',
        url: `/reservas/${reserva.id}`,
      })

      expect(response.statusCode).toBe(401)
    })
  })
})

describe('Reservas Routes - endereço da ficha: endereco_estrangeiro e cmun', () => {
  const OTHER_HOTEL_ID = 'hotel-res-outro'
  let app: FastifyInstance

  /** Rev. 2: every ficha save validates the whole FNRH ficha. */
  const FICHA_SEM_ENDERECO = {
    nome_completo: 'Ana Souza',
    nacionalidade: 'Brasileira',
    data_nascimento: '1990-05-07',
    sexo: 'F',
    profissao: 'Médica',
    tipo_documento: 'rg',
    numero_documento: '12345678',
    telefone: '11999998888',
    motivo_viagem: 'Lazer',
    meio_transporte: 'Carro',
  }

  const ENDERECO_CONSULTADO = {
    ...FICHA_SEM_ENDERECO,
    logradouro: 'Avenida Paulista',
    numero_endereco: '1000',
    complemento: 'Sala 1',
    bairro: 'Bela Vista',
    cidade: 'São Paulo',
    estado: 'SP',
    cep: '01310-930',
    pais_residencia: 'Brasil',
    endereco_estrangeiro: false,
    cmun: '3550308',
  }

  beforeEach(async () => {
    guests_repo = new InMemoryGuestRepository()
    guest_addresses = new InMemoryGuestAddressRepository()
    hospedes_repo = new InMemoryReservaHospedeRepository(
      guest_addresses,
      guests_repo
    )
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    quartos_repo = new InMemoryQuartoRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()
    parceiros_repo = new InMemoryParceiroComercialRepository()

    app = await build_app()
  })

  async function criar_reserva(hotel_id: string) {
    const reserva = await reservas_repo.create({
      hotel_id,
      codigo: 'RES-0201',
      titular_nome: 'Ana Souza',
      quarto_id: 'q1',
      regime_alimentacao_id: 'r1',
      check_in: '2026-12-01',
      check_out: '2026-12-03',
      quantidade_adultos: 1,
      valor_total: '1500.00',
      detalhamento_diarias: [],
      token_fnrh: 'token-cep-1234567890abcdef1234',
      status: 'confirmada',
    })
    return reserva
  }

  it('salva CEP só com dígitos, endereco_estrangeiro e cmun e devolve no GET (CA01, CA12)', async () => {
    const token = make_token(app, HOTEL_ID)
    const reserva = await criar_reserva(HOTEL_ID)

    const salvo = await app.inject({
      method: 'PUT',
      url: `/reservas/${reserva.id}/hospedes/1`,
      cookies: { token },
      payload: ENDERECO_CONSULTADO,
    })

    expect(salvo.statusCode).toBe(200)
    expect(salvo.json()).toMatchObject({
      cep: '01310930',
      endereco_estrangeiro: false,
      cmun: '3550308',
    })

    const buscado = await app.inject({
      method: 'GET',
      url: `/reservas/${reserva.id}`,
      cookies: { token },
    })

    expect(buscado.statusCode).toBe(200)
    expect(buscado.json().hospedes[0]).toMatchObject({
      cep: '01310930',
      endereco_estrangeiro: false,
      cmun: '3550308',
    })
  })

  it('mantém o código postal estrangeiro alfanumérico e salva cmun como null (CA03, CA11)', async () => {
    const token = make_token(app, HOTEL_ID)
    const reserva = await criar_reserva(HOTEL_ID)

    const response = await app.inject({
      method: 'PUT',
      url: `/reservas/${reserva.id}/hospedes/1`,
      cookies: { token },
      payload: {
        ...ENDERECO_CONSULTADO,
        logradouro: undefined,
        cidade: undefined,
        estado: undefined,
        cep: ' SW1A 1AA ',
        pais_residencia: 'Reino Unido',
        endereco_estrangeiro: true,
        cmun: '3550308',
      },
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({
      cep: 'SW1A 1AA',
      endereco_estrangeiro: true,
      cmun: null,
    })
  })

  it.each([
    ['CEP brasileiro com 7 dígitos', { cep: '0131093' }],
    ['cmun com 6 dígitos', { cmun: '355030' }],
    ['cmun com letras', { cmun: 'ABC1234' }],
    [
      'código postal estrangeiro com 11 caracteres',
      { cep: 'SW1A 1AA 12', endereco_estrangeiro: true, cmun: null },
    ],
  ])('responde 400 para %s e não altera a ficha (CA11)', async (_caso, extra) => {
    const token = make_token(app, HOTEL_ID)
    const reserva = await criar_reserva(HOTEL_ID)

    const response = await app.inject({
      method: 'PUT',
      url: `/reservas/${reserva.id}/hospedes/1`,
      cookies: { token },
      payload: { ...ENDERECO_CONSULTADO, ...extra },
    })

    expect(response.statusCode).toBe(400)
    expect(hospedes_repo.items).toHaveLength(0)
    expect(guest_addresses.items).toHaveLength(0)
    expect(reserva.id).toBeDefined()
  })

  it('responde 404 quando o hotel B tenta salvar a ficha de uma reserva do hotel A (CA15)', async () => {
    const token_b = make_token(app, OTHER_HOTEL_ID)
    const reserva = await criar_reserva(HOTEL_ID)

    const response = await app.inject({
      method: 'PUT',
      url: `/reservas/${reserva.id}/hospedes/1`,
      cookies: { token: token_b },
      payload: ENDERECO_CONSULTADO,
    })

    expect(response.statusCode).toBe(404)
    expect(reserva.id).toBeDefined()
    expect(hospedes_repo.items).toHaveLength(0)
    expect(guest_addresses.items).toHaveLength(0)
    const { data } = await guests_repo.list(OTHER_HOTEL_ID, {
      pagina: 1,
      limite: 50,
    })
    expect(data).toEqual([])
  })
})

/**
 * Rev. 1/Rev. 2: internal ficha save writes the guest record + address and
 * upserts the pivot row; incomplete fichas → 400; conflicts → 409.
 */
describe('Reservas Routes - PUT /reservas/:id/hospedes/:posicao (Rev. 1/Rev. 2)', () => {
  let app: FastifyInstance

  const FICHA_COMPLETA = {
    nome_completo: 'Marcos Braz',
    nacionalidade: 'Brasileira',
    data_nascimento: '1985-05-20',
    sexo: 'Masculino',
    profissao: 'Engenheiro',
    tipo_documento: 'rg',
    numero_documento: '12345678',
    logradouro: 'Av Paulista',
    cidade: 'São Paulo',
    estado: 'SP',
    telefone: '11999998888',
    motivo_viagem: 'Lazer',
    meio_transporte: 'Avião',
  }

  beforeEach(async () => {
    guests_repo = new InMemoryGuestRepository()
    guest_addresses = new InMemoryGuestAddressRepository()
    hospedes_repo = new InMemoryReservaHospedeRepository(
      guest_addresses,
      guests_repo
    )
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    quartos_repo = new InMemoryQuartoRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()
    parceiros_repo = new InMemoryParceiroComercialRepository()

    app = await build_app()
  })

  function criar_reserva(hotel_id = HOTEL_ID) {
    return reservas_repo.create({
      hotel_id,
      codigo: `RES-${reservas_repo.items.length + 1}`,
      titular_nome: 'Marcos',
      quarto_id: 'q1',
      regime_alimentacao_id: 'r1',
      check_in: '2026-12-01',
      check_out: '2026-12-03',
      quantidade_adultos: 2,
      valor_total: '500.00',
      detalhamento_diarias: [],
      token_fnrh: `token-ficha-${reservas_repo.items.length + 1}-abcdef123456`,
      status: 'confirmada',
    })
  }

  async function link_guest(
    reserva_id: string,
    posicao: number,
    data: { nome_completo: string; numero_documento?: string }
  ) {
    const guest = await guests_repo.create(HOTEL_ID, {
      nome_completo: data.nome_completo,
      tipo_documento: data.numero_documento ? 'rg' : null,
      numero_documento: data.numero_documento ?? null,
    })
    await hospedes_repo.create({
      hotel_id: HOTEL_ID,
      reserva_id,
      hospede_id: guest.id,
      posicao,
      ficha_status: 'pendente',
      preenchido_por: null,
      preenchido_em: null,
    })
    return guest
  }

  function put_ficha(
    reserva_id: string,
    posicao: number,
    payload: object,
    hotel_id = HOTEL_ID
  ) {
    return app.inject({
      method: 'PUT',
      url: `/reservas/${reserva_id}/hospedes/${posicao}`,
      cookies: { token: make_token(app, hotel_id) },
      payload,
    })
  }

  it('posição vazia: responde 200, cria o hóspede e devolve a ficha preenchida pelo hotel (CA19)', async () => {
    const reserva = await criar_reserva()

    const res = await put_ficha(reserva.id, 2, FICHA_COMPLETA)

    expect(res.statusCode).toBe(200)
    const { data } = await guests_repo.list(HOTEL_ID, { pagina: 1, limite: 50 })
    expect(res.json()).toMatchObject({
      posicao: 2,
      hospede_id: data[0].id,
      nome_completo: 'Marcos Braz',
      ficha_status: 'preenchida',
      preenchido_por: 'hotel',
    })
    expect(res.json().id).toEqual(expect.any(String))
  })

  it('posição vinculada: atualiza o cadastro do hóspede (CA20)', async () => {
    const reserva = await criar_reserva()
    const guest = await link_guest(reserva.id, 1, {
      nome_completo: 'Marcos Antigo',
    })

    const res = await put_ficha(reserva.id, 1, FICHA_COMPLETA)

    expect(res.statusCode).toBe(200)
    expect(res.json().hospede_id).toBe(guest.id)
    expect(await guests_repo.find_by_id(HOTEL_ID, guest.id)).toMatchObject({
      nome_completo: 'Marcos Braz',
    })
  })

  it('ficha incompleta → 400 e nada é gravado (CA27)', async () => {
    const reserva = await criar_reserva()

    const res = await put_ficha(reserva.id, 1, { nome_completo: 'Marcos Braz' })

    expect(res.statusCode).toBe(400)
    expect(hospedes_repo.items).toHaveLength(0)
    const { meta } = await guests_repo.list(HOTEL_ID, { pagina: 1, limite: 50 })
    expect(meta.total).toBe(0)
  })

  it('sem nome_completo em posição vazia → 400 (CA19)', async () => {
    const reserva = await criar_reserva()
    const { nome_completo: _omit, ...sem_nome } = FICHA_COMPLETA

    const res = await put_ficha(reserva.id, 1, sem_nome)

    expect(res.statusCode).toBe(400)
    expect(hospedes_repo.items).toHaveLength(0)
  })

  it('aceita concluir e o ignora (CA27)', async () => {
    const reserva = await criar_reserva()

    const res = await put_ficha(reserva.id, 1, {
      ...FICHA_COMPLETA,
      concluir: false,
    })

    expect(res.statusCode).toBe(200)
    expect(res.json().ficha_status).toBe('preenchida')
  })

  it('409 quando o hóspede já está em outra posição da reserva (CA21)', async () => {
    const reserva = await criar_reserva()
    await link_guest(reserva.id, 1, {
      nome_completo: 'Marcos Braz',
      numero_documento: '12345678',
    })

    const res = await put_ficha(reserva.id, 2, FICHA_COMPLETA)

    expect(res.statusCode).toBe(409)
    expect(res.json()).toEqual({
      message: 'Este hóspede já está em outra posição da reserva.',
    })
    expect(hospedes_repo.items).toHaveLength(1)
  })

  it('409 ao trocar o documento para o de outro hóspede do hotel (CA21)', async () => {
    const reserva = await criar_reserva()
    const vinculado = await link_guest(reserva.id, 1, {
      nome_completo: 'Marcos Antigo',
      numero_documento: '99999999',
    })
    await guests_repo.create(HOTEL_ID, {
      nome_completo: 'Dono do Documento',
      tipo_documento: 'rg',
      numero_documento: '12345678',
    })

    const res = await put_ficha(reserva.id, 1, FICHA_COMPLETA)

    expect(res.statusCode).toBe(409)
    expect(res.json()).toEqual({
      message: 'Já existe hóspede com este documento.',
    })
    expect(await guests_repo.find_by_id(HOTEL_ID, vinculado.id)).toMatchObject({
      numero_documento: '99999999',
    })
  })

  it('404 para reserva de outro hotel e nada é gravado (RNF01)', async () => {
    const reserva = await criar_reserva()

    const res = await put_ficha(
      reserva.id,
      1,
      FICHA_COMPLETA,
      'hotel-res-outro'
    )

    expect(res.statusCode).toBe(404)
    expect(hospedes_repo.items).toHaveLength(0)
  })
})

/**
 * Spec 042 - per-night discounts, per-group limit and master authorization.
 * Authorization tokens are signed with `app.jwt` using the claims hotel_id,
 * requester_id and master_id (see QA report: assumed token format).
 */
describe('Reservas Routes - descontos e limite (spec 042)', () => {
  const OTHER_HOTEL = 'hotel-res-outro'
  let app: FastifyInstance
  let regime_id: string
  let quarto_id: string
  let common_id: string
  let master_id: string
  let unlimited_id: string

  function token_de(user_id: string, hotel_id = HOTEL_ID) {
    return app.jwt.sign(
      {
        sub: user_id,
        user: {
          hotelId: hotel_id,
          nomecompleto: 'Usuário',
          email: `${user_id}@teste.com`,
        },
      },
      { expiresIn: '1h' }
    )
  }

  function authorization_token(
    claims: Partial<{
      hotel_id: string
      requester_id: string
      master_id: string
    }> = {}
  ) {
    return app.jwt.sign(
      {
        hotel_id: HOTEL_ID,
        requester_id: common_id,
        master_id,
        ...claims,
      },
      { expiresIn: '5m' }
    )
  }

  function seed_user(id: string, grupos_ids: string | null) {
    user_repo.seed(
      new User({
        id,
        hotel_id: HOTEL_ID,
        nome_completo: id,
        email: `${id}@teste.com`,
        senha: 'hash',
        nascimento: new Date('1990-01-01'),
        genero: 'Masculino',
        celular: '11999999999',
        cpf: '00000000000',
        grupos_ids,
      })
    )
  }

  beforeEach(async () => {
    guests_repo = new InMemoryGuestRepository()
    guest_addresses = new InMemoryGuestAddressRepository()
    hospedes_repo = new InMemoryReservaHospedeRepository(
      guest_addresses,
      guests_repo
    )
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    quartos_repo = new InMemoryQuartoRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()
    parceiros_repo = new InMemoryParceiroComercialRepository()
    config_repo = new InMemoryHotelConfiguracaoRepository()
    group_repo = new InMemoryGroupRepository()
    user_repo = new InMemoryUserRepository()
    config_repo.seedHotel({ id: HOTEL_ID, aceita_pets: true })
    config_repo.seedHotel({ id: OTHER_HOTEL, aceita_pets: true })

    app = await build_app()

    const regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })
    regime_id = regime.id
    const quarto = await quartos_repo.create({
      hotel_id: HOTEL_ID,
      categoria_id: 'cat-master',
      identificacao: '201',
      limite_hospedes: 4,
      camas: [{ tipo: 'casal', quantidade: 2 }],
    })
    quarto_id = quarto.id
    await tarifarios_repo.create({
      hotel_id: HOTEL_ID,
      categoria_quarto_ids: ['cat-master'],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifário Master',
      valor_diaria: '300.00',
      datas: ['2026-12-10', '2026-12-11', '2026-12-12'],
      ativo: true,
    })

    const g_limited = await group_repo.create({
      hotel_id: HOTEL_ID,
      grupo: 'Recepção',
      discount_limit: 10,
    })
    const g_master = await group_repo.create({
      hotel_id: HOTEL_ID,
      grupo: 'Gerência',
      master: 'S',
    })
    const g_unlimited = await group_repo.create({
      hotel_id: HOTEL_ID,
      grupo: 'Comercial',
      unlimited_discount_allowed: true,
    })
    common_id = 'user-comum'
    master_id = 'user-master'
    unlimited_id = 'user-ilimitado'
    seed_user(common_id, g_limited.id)
    seed_user(master_id, g_master.id)
    seed_user(unlimited_id, g_unlimited.id)
  })

  function post_reservation(
    extra: Record<string, unknown> = {},
    user_id = master_id
  ) {
    return app.inject({
      method: 'POST',
      url: '/reservas',
      cookies: { token: token_de(user_id) },
      payload: {
        titular_nome: 'Mariana Costa',
        quarto_id,
        regime_alimentacao_id: regime_id,
        check_in: '2026-12-10',
        check_out: '2026-12-13', // 3 noites x 300,00 = 900,00
        quantidade_adultos: 2,
        ...extra,
      },
    })
  }

  describe('POST /reservas - payload e resposta', () => {
    it('applies the per-night discount and returns bruto, desconto and liquido per night and the totals', async () => {
      const res = await post_reservation({
        daily_discounts: [{ data: '2026-12-11', discount_percentage: 10 }],
        cupom_desconto: 'VERAO2026',
      })

      expect(res.statusCode).toBe(201)
      const body = res.json()
      expect(body.gross_total).toBe('900.00')
      expect(body.discount_total).toBe('30.00')
      expect(body.valor_total).toBe('870.00')
      expect(body.cupom_desconto).toBe('VERAO2026')
      expect(body.coupon_code).toBeUndefined()
      expect(body.detalhamento_diarias[1]).toMatchObject({
        data: '2026-12-11',
        gross_value: '300.00',
        net_value: '270.00',
      })
      expect(Number(body.detalhamento_diarias[1].discount_percentage)).toBe(10)
    })

    it('applies a general R$ discount and returns discount_type', async () => {
      const res = await post_reservation({
        general_discount: { type: 'valor', value: 90 },
      })

      expect(res.statusCode).toBe(201)
      expect(res.json().discount_type).toBe('valor')
      expect(res.json().valor_total).toBe('810.00')
    })

    it.each([
      [
        'percentage above 100',
        {
          daily_discounts: [{ data: '2026-12-10', discount_percentage: 100.5 }],
        },
      ],
      [
        'negative percentage',
        {
          daily_discounts: [{ data: '2026-12-10', discount_percentage: -1 }],
        },
      ],
      [
        'percentage with 3 decimals',
        {
          daily_discounts: [
            { data: '2026-12-10', discount_percentage: 10.123 },
          ],
        },
      ],
      [
        'invalid general_discount.tipo',
        { general_discount: { type: 'cupom', value: 10 } },
      ],
      [
        'negative general_discount.valor',
        { general_discount: { type: 'valor', value: -5 } },
      ],
      ['coupon longer than 50 chars', { cupom_desconto: 'X'.repeat(51) }],
      [
        'daily_discounts without data',
        { daily_discounts: [{ discount_percentage: 5 }] },
      ],
    ])('returns 400 for %s and stores nothing', async (_label, extra) => {
      const res = await post_reservation(extra)

      expect(res.statusCode).toBe(400)
      expect(reservas_repo.items).toHaveLength(0)
    })

    it('returns 422 for a R$ discount greater than the gross total', async () => {
      const res = await post_reservation({
        general_discount: { type: 'valor', value: 900.01 },
      })

      expect(res.statusCode).toBe(422)
      expect(reservas_repo.items).toHaveLength(0)
    })

    it('returns 422 for a discount on a date outside the stay', async () => {
      const res = await post_reservation({
        daily_discounts: [{ data: '2030-01-01', discount_percentage: 5 }],
      })

      expect(res.statusCode).toBe(422)
    })

    it('returns 422 for pets when the hotel does not accept pets', async () => {
      config_repo.seedHotel({ id: HOTEL_ID, aceita_pets: false })

      const res = await post_reservation({ quantidade_pets: 1 })

      expect(res.statusCode).toBe(422)
      expect(reservas_repo.items).toHaveLength(0)
    })

    it('returns 401 without authentication', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/reservas',
        payload: { general_discount: { type: 'percentual', value: 10 } },
      })

      expect(res.statusCode).toBe(401)
    })
  })

  describe('POST /reservas - limite de desconto', () => {
    it('returns 403 DISCOUNT_LIMIT_EXCEEDED when above the limit without token and stores nothing', async () => {
      const res = await post_reservation(
        { general_discount: { type: 'percentual', value: 25 } },
        common_id
      )

      expect(res.statusCode).toBe(403)
      expect(res.json().code).toBe('DISCOUNT_LIMIT_EXCEEDED')
      expect(reservas_repo.items).toHaveLength(0)
    })

    it('returns 201 exactly at the limit without token', async () => {
      const res = await post_reservation(
        { general_discount: { type: 'percentual', value: 10 } },
        common_id
      )

      expect(res.statusCode).toBe(201)
    })

    it('returns 201 with a valid token and records the authorizing master', async () => {
      const res = await post_reservation(
        {
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: authorization_token(),
        },
        common_id
      )

      expect(res.statusCode).toBe(201)
      expect(res.json().discount_authorized_by_id).toBe(master_id)
    })

    it('returns 403 for a malformed token', async () => {
      const res = await post_reservation(
        {
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: 'lixo',
        },
        common_id
      )

      expect(res.statusCode).toBe(403)
      expect(res.json().code).toBe('DISCOUNT_LIMIT_EXCEEDED')
    })

    it('returns 403 for a token issued for another hotel (tenant isolation)', async () => {
      const res = await post_reservation(
        {
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: authorization_token({
            hotel_id: OTHER_HOTEL,
          }),
        },
        common_id
      )

      expect(res.statusCode).toBe(403)
    })

    it('returns 403 for a token issued for another requester', async () => {
      const res = await post_reservation(
        {
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: authorization_token({
            requester_id: unlimited_id,
          }),
        },
        common_id
      )

      expect(res.statusCode).toBe(403)
    })

    it.each([
      'master',
      'unlimited-permission',
    ])('returns 201 for a %s user with a 90 percent discount and no token', async type => {
      const user = type === 'master' ? master_id : unlimited_id
      const res = await post_reservation(
        { general_discount: { type: 'percentual', value: 90 } },
        user
      )

      expect(res.statusCode).toBe(201)
      expect(res.json().valor_total).toBe('90.00')
    })

    it('ignores hotel_id sent in the body (hotel comes from the JWT)', async () => {
      const res = await post_reservation({
        hotel_id: OTHER_HOTEL,
        general_discount: { type: 'percentual', value: 10 },
      })

      expect(res.statusCode).toBe(201)
      expect(res.json().hotel_id).toBe(HOTEL_ID)
    })
  })

  describe('PUT /reservas/:id', () => {
    async function create_reservation_base() {
      const res = await post_reservation()
      return res.json().id as string
    }

    it('applies a discount on edit and returns the recomputed totals', async () => {
      const id = await create_reservation_base()

      const res = await app.inject({
        method: 'PUT',
        url: `/reservas/${id}`,
        cookies: { token: token_de(master_id) },
        payload: { general_discount: { type: 'percentual', value: 10 } },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().gross_total).toBe('900.00')
      expect(res.json().valor_total).toBe('810.00')
    })

    it('returns 403 DISCOUNT_LIMIT_EXCEEDED on edit above the limit without token and keeps the total', async () => {
      const id = await create_reservation_base()

      const res = await app.inject({
        method: 'PUT',
        url: `/reservas/${id}`,
        cookies: { token: token_de(common_id) },
        payload: { general_discount: { type: 'percentual', value: 25 } },
      })

      expect(res.statusCode).toBe(403)
      expect(res.json().code).toBe('DISCOUNT_LIMIT_EXCEEDED')
      expect((await reservas_repo.find_by_id(id, HOTEL_ID))?.valor_total).toBe(
        '900.00'
      )
    })

    it('returns 400 for a percentage out of range on edit', async () => {
      const id = await create_reservation_base()

      const res = await app.inject({
        method: 'PUT',
        url: `/reservas/${id}`,
        cookies: { token: token_de(master_id) },
        payload: {
          daily_discounts: [{ data: '2026-12-10', discount_percentage: 101 }],
        },
      })

      expect(res.statusCode).toBe(400)
    })

    it('PUT returns cupom_desconto (not coupon_code) and GET returns the same', async () => {
      const id = await create_reservation_base()

      const put = await app.inject({
        method: 'PUT',
        url: `/reservas/${id}`,
        cookies: { token: token_de(master_id) },
        payload: {
          general_discount: { type: 'valor', value: 90 },
          cupom_desconto: 'VERAO2026',
        },
      })
      expect(put.statusCode).toBe(200)
      expect(put.json().cupom_desconto).toBe('VERAO2026')
      expect(put.json().coupon_code).toBeUndefined()

      const get = await app.inject({
        method: 'GET',
        url: `/reservas/${id}`,
        cookies: { token: token_de(master_id) },
      })
      expect(get.statusCode).toBe(200)
      expect(get.json().cupom_desconto).toBe('VERAO2026')
      expect(get.json().coupon_code).toBeUndefined()
    })

    it('keeps the saved discounts when the PUT carries no discount fields', async () => {
      const id = await create_reservation_base()
      await app.inject({
        method: 'PUT',
        url: `/reservas/${id}`,
        cookies: { token: token_de(master_id) },
        payload: { general_discount: { type: 'percentual', value: 10 } },
      })

      const res = await app.inject({
        method: 'PUT',
        url: `/reservas/${id}`,
        cookies: { token: token_de(common_id) },
        payload: { titular_nome: 'Novo Titular' },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().discount_type).toBe('percentual')
      expect(res.json().valor_total).toBe('810.00')
    })

    it('clears every discount with daily_discounts [] and general_discount null', async () => {
      const id = await create_reservation_base()
      await app.inject({
        method: 'PUT',
        url: `/reservas/${id}`,
        cookies: { token: token_de(master_id) },
        payload: { general_discount: { type: 'percentual', value: 10 } },
      })

      const res = await app.inject({
        method: 'PUT',
        url: `/reservas/${id}`,
        cookies: { token: token_de(master_id) },
        payload: { daily_discounts: [], general_discount: null },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().discount_total).toBe('0.00')
      expect(res.json().discount_type).toBeNull()
      expect(res.json().valor_total).toBe('900.00')
    })

    it('does not let hotel B read or clear the discounts of hotel A (tenant isolation)', async () => {
      const id = await create_reservation_base()
      await app.inject({
        method: 'PUT',
        url: `/reservas/${id}`,
        cookies: { token: token_de(master_id) },
        payload: { general_discount: { type: 'percentual', value: 10 } },
      })

      const res = await app.inject({
        method: 'PUT',
        url: `/reservas/${id}`,
        cookies: { token: token_de(master_id, OTHER_HOTEL) },
        payload: { daily_discounts: [], general_discount: null },
      })

      expect(res.statusCode).toBe(404)
      expect((await reservas_repo.find_by_id(id, HOTEL_ID))?.valor_total).toBe(
        '810.00'
      )
    })

    it('returns 404 when hotel B tries to discount a reservation of hotel A (tenant isolation)', async () => {
      const id = await create_reservation_base()

      const res = await app.inject({
        method: 'PUT',
        url: `/reservas/${id}`,
        cookies: { token: token_de(master_id, OTHER_HOTEL) },
        payload: { general_discount: { type: 'percentual', value: 50 } },
      })

      expect(res.statusCode).toBe(404)
      expect((await reservas_repo.find_by_id(id, HOTEL_ID))?.valor_total).toBe(
        '900.00'
      )
    })
  })
})

/**
 * feat_guest_search_and_link (RF11, RF13, CA08, CA11): POST /reservas with
 * hospede_id links position 1 to the guest and copies its FNRH fields.
 */
describe('Reservas Routes - POST /reservas: titular vinculado ao cadastro (Rev. 1, CA15-CA18)', () => {
  const OTHER_HOTEL = 'hotel-res-999'
  const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000'
  let app: FastifyInstance
  let quarto_id: string
  let regime_id: string

  beforeEach(async () => {
    guests_repo = new InMemoryGuestRepository()
    guest_addresses = new InMemoryGuestAddressRepository()
    hospedes_repo = new InMemoryReservaHospedeRepository(
      guest_addresses,
      guests_repo
    )
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    quartos_repo = new InMemoryQuartoRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()
    parceiros_repo = new InMemoryParceiroComercialRepository()

    app = await build_app()

    const regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })
    regime_id = regime.id
    const quarto = await quartos_repo.create({
      hotel_id: HOTEL_ID,
      categoria_id: 'cat-master',
      identificacao: '201',
      limite_hospedes: 4,
      camas: [{ tipo: 'casal', quantidade: 2 }],
    })
    quarto_id = quarto.id
    await tarifarios_repo.create({
      hotel_id: HOTEL_ID,
      categoria_quarto_ids: ['cat-master'],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifário Master',
      valor_diaria: '300.00',
      datas: ['2026-12-10', '2026-12-11'],
      ativo: true,
    })
  })

  /** A guest that passes FNRH `validar_cadastro`. */
  async function seed_complete_guest(hotel_id = HOTEL_ID) {
    const guest = await guests_repo.create(hotel_id, {
      nome_completo: 'Mariana Costa Cadastro',
      tipo_documento: 'cpf',
      numero_documento: '52998224725',
      data_nascimento: '1992-07-01',
      nacionalidade: 'Brasileira',
      sexo: 'F',
      profissao: 'Médica',
      telefone: '11777776666',
      email: 'cadastro@exemplo.com',
    })
    await guest_addresses.create(hotel_id, guest.id, {
      logradouro: 'Rua das Flores',
      numero_endereco: '10',
      complemento: null,
      bairro: 'Centro',
      cidade: 'São Paulo',
      estado: 'SP',
      cep: '01001000',
      pais_residencia: 'Brasil',
      estrangeiro: false,
      cmun: '3550308',
    })
    return guest
  }

  function post_reserva(extra: Record<string, unknown> = {}) {
    return app.inject({
      method: 'POST',
      url: '/reservas',
      cookies: { token: make_token(app, HOTEL_ID) },
      payload: {
        titular_nome: 'Mariana Costa',
        titular_telefone: '11988887777',
        titular_email: 'mariana@exemplo.com',
        quarto_id,
        regime_alimentacao_id: regime_id,
        check_in: '2026-12-10',
        check_out: '2026-12-12',
        quantidade_adultos: 2,
        quantidade_criancas: 1,
        ...extra,
      },
    })
  }

  async function guests_of(hotel_id: string) {
    const { data } = await guests_repo.list(hotel_id, {
      pagina: 1,
      limite: 50,
    })
    return data
  }

  it('com hospede_id de cadastro completo: posição 1 preenchida via sistema e as demais virtuais (CA15, CA18)', async () => {
    const guest = await seed_complete_guest()

    const res = await post_reserva({ hospede_id: guest.id })

    expect(res.statusCode).toBe(201)
    const { hospedes } = res.json()
    expect(hospedes).toHaveLength(3)
    expect(hospedes[0]).toMatchObject({
      posicao: 1,
      hospede_id: guest.id,
      ficha_status: 'preenchida',
      preenchido_por: 'sistema',
      preenchido_em: new Date(guest.updated_at).toISOString(),
      nome_completo: 'Mariana Costa Cadastro',
      numero_documento: '52998224725',
      cidade: 'São Paulo',
    })
    expect(hospedes[1]).toMatchObject({
      posicao: 2,
      id: null,
      hospede_id: null,
    })
    expect(hospedes[2]).toMatchObject({
      posicao: 3,
      id: null,
      hospede_id: null,
    })
    expect(hospedes_repo.items).toHaveLength(1)
  })

  it('sem hospede_id e sem cadastro: cria o hóspede e a posição 1 fica pendente sem preenchido_por (CA16)', async () => {
    const res = await post_reserva()

    expect(res.statusCode).toBe(201)
    const [created] = await guests_of(HOTEL_ID)
    expect(created).toMatchObject({
      nome_completo: 'Mariana Costa',
      telefone: '11988887777',
      email: 'mariana@exemplo.com',
    })
    expect(res.json().hospedes[0]).toMatchObject({
      hospede_id: created.id,
      ficha_status: 'pendente',
      preenchido_por: null,
      preenchido_em: null,
    })
  })

  it('sem hospede_id: vincula o único cadastro com o mesmo telefone sem alterá-lo (CA16)', async () => {
    const guest = await guests_repo.create(HOTEL_ID, {
      nome_completo: 'Cadastro Pelo Telefone',
      telefone: '11988887777',
    })

    const res = await post_reserva()

    expect(res.statusCode).toBe(201)
    expect(res.json().hospedes[0]).toMatchObject({
      hospede_id: guest.id,
      preenchido_por: 'sistema',
      ficha_status: 'pendente',
    })
    expect(await guests_of(HOTEL_ID)).toHaveLength(1)
    expect(await guests_repo.find_by_id(HOTEL_ID, guest.id)).toMatchObject({
      nome_completo: 'Cadastro Pelo Telefone',
      email: null,
    })
  })

  it('cadastro de outro hotel com o mesmo contato nunca é vinculado: cria um no hotel do JWT (CA17)', async () => {
    const other = await guests_repo.create(OTHER_HOTEL, {
      nome_completo: 'Outro Hotel',
      telefone: '11988887777',
      email: 'mariana@exemplo.com',
    })

    const res = await post_reserva()

    expect(res.statusCode).toBe(201)
    const [created] = await guests_of(HOTEL_ID)
    expect(res.json().hospedes[0].hospede_id).toBe(created.id)
    expect(res.json().hospedes[0].hospede_id).not.toBe(other.id)
  })

  it('404 para hospede_id de outro hotel e nada é gravado (CA18)', async () => {
    const other = await seed_complete_guest(OTHER_HOTEL)

    const res = await post_reserva({ hospede_id: other.id })

    expect(res.statusCode).toBe(404)
    expect(res.json()).toEqual({ message: 'Hóspede não encontrado.' })
    expect(reservas_repo.items).toHaveLength(0)
    expect(hospedes_repo.items).toHaveLength(0)
    expect(await guests_of(HOTEL_ID)).toHaveLength(0)
  })

  it('404 para hospede_id inexistente (RF13)', async () => {
    const res = await post_reserva({ hospede_id: UNKNOWN_ID })

    expect(res.statusCode).toBe(404)
    expect(res.json()).toEqual({ message: 'Hóspede não encontrado.' })
  })

  it('400 quando hospede_id não é uuid', async () => {
    const res = await post_reserva({ hospede_id: 'abc' })

    expect(res.statusCode).toBe(400)
    expect(reservas_repo.items).toHaveLength(0)
  })

  it('400 quando o telefone do titular é inválido para o cadastro e nada é gravado (RF18)', async () => {
    const res = await post_reserva({ titular_telefone: '12345' })

    expect(res.statusCode).toBe(400)
    expect(reservas_repo.items).toHaveLength(0)
    expect(hospedes_repo.items).toHaveLength(0)
    expect(await guests_of(HOTEL_ID)).toHaveLength(0)
  })
})
