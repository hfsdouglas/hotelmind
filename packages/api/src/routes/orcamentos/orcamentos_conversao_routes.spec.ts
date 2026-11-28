import { randomUUID } from 'node:crypto'
import fastifyCookie from '@fastify/cookie'
import { fastifyJwt } from '@fastify/jwt'
import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Orcamento, type OrcamentoProps } from '@/core/entities/orcamento'
import type { Quarto } from '@/core/entities/quarto'
import type { RegimeAlimentacao } from '@/core/entities/regime_alimentacao'
import { InMemoryCategoriaQuartoRepository } from '@/core/repositories/categorias_quartos/in-memory/in_memory_categoria_quarto_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { InMemoryLeadRepository } from '@/core/repositories/leads/in-memory/in_memory_lead_repository'
import { InMemoryOrcamentoRepository } from '@/core/repositories/orcamentos/in-memory/in_memory_orcamento_repository'
import { InMemoryParceiroComercialRepository } from '@/core/repositories/parceiros_comerciais/in-memory/in_memory_parceiro_comercial_repository'
import { InMemoryQuartoRepository } from '@/core/repositories/quartos/in-memory/in_memory_quarto_repository'
import { InMemoryRegimeAlimentacaoRepository } from '@/core/repositories/regimes_alimentacao/in-memory/in_memory_regime_alimentacao_repository'
import {
  InMemoryReservaHospedeRepository,
  InMemoryReservaRepository,
} from '@/core/repositories/reservas/in-memory/in_memory_reserva_repository'
import { InMemoryTarifarioRepository } from '@/core/repositories/tarifarios/in-memory/in_memory_tarifario_repository'
import authPlugin from '@/plugins/auth_plugin'
import { orcamentos_routes } from './orcamentos_routes'

const HOTEL_ID = 'hotel-123'
const OUTRO_HOTEL = 'hotel-B'
const TEST_SECRET = 'test-jwt-secret-xyz'
const CATEGORIA = 'cat-luxo'

let orcamentos_repo: InMemoryOrcamentoRepository
let leads_repo: InMemoryLeadRepository
let regimes_repo: InMemoryRegimeAlimentacaoRepository
let categorias_repo: InMemoryCategoriaQuartoRepository
let tarifarios_repo: InMemoryTarifarioRepository
let parceiros_repo: InMemoryParceiroComercialRepository
let reservas_repo: InMemoryReservaRepository
let hospedes_repo: InMemoryReservaHospedeRepository
let quartos_repo: InMemoryQuartoRepository
let guests_repo: InMemoryGuestRepository

vi.mock('@/lib/prisma', () => ({ db: {} }))

vi.mock(
  '@/core/repositories/orcamentos/implementation/postgres_orcamento_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresOrcamentoRepository: vi.fn(function () {
      return orcamentos_repo
    }),
  })
)

vi.mock(
  '@/core/repositories/leads/implementation/postgres_lead_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresLeadRepository: vi.fn(function () {
      return leads_repo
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
  '@/core/repositories/categorias_quartos/implementation/postgres_categoria_quarto_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresCategoriaQuartoRepository: vi.fn(function () {
      return categorias_repo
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
  '@/core/repositories/guests/implementation/postgres_guest_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresGuestRepository: vi.fn(function () {
      return guests_repo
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
  await app.register(orcamentos_routes)
  await app.ready()

  return app
}

function make_token(app: FastifyInstance, hotel_id: string) {
  return app.jwt.sign(
    {
      sub: 'user-1',
      user: {
        hotelId: hotel_id,
        nomecompleto: 'Gestor Hotel',
        email: `gestor@${hotel_id}.com`,
      },
    },
    { expiresIn: '1h' }
  )
}

describe('Orcamentos Routes: conversão em reserva', () => {
  let app: FastifyInstance
  let regime: RegimeAlimentacao
  let quarto: Quarto

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-24T12:00:00Z'))

    orcamentos_repo = new InMemoryOrcamentoRepository()
    leads_repo = new InMemoryLeadRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    categorias_repo = new InMemoryCategoriaQuartoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()
    parceiros_repo = new InMemoryParceiroComercialRepository()
    guests_repo = new InMemoryGuestRepository()
    hospedes_repo = new InMemoryReservaHospedeRepository(undefined, guests_repo)
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    quartos_repo = new InMemoryQuartoRepository()

    regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })
    quarto = await criar_quarto(HOTEL_ID, '101')
    await tarifarios_repo.create({
      hotel_id: HOTEL_ID,
      categoria_quarto_ids: [CATEGORIA],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifa Luxo',
      valor_diaria: '500.00',
      datas: ['2026-12-01', '2026-12-02', '2026-12-03'],
      ativo: true,
    })

    app = await build_app()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function criar_quarto(
    hotel_id: string,
    identificacao: string,
    categoria_id = CATEGORIA
  ) {
    return quartos_repo.create({
      hotel_id,
      categoria_id,
      identificacao,
      limite_hospedes: 4,
      camas: [{ tipo: 'casal', quantidade: 1 }],
    })
  }

  function seed_orcamento(
    overrides: Partial<OrcamentoProps> = {},
    hotel_id = HOTEL_ID
  ): Orcamento {
    const orcamento = new Orcamento({
      id: randomUUID(),
      hotel_id,
      lead_id: 'lead-1',
      regime_alimentacao_id: regime.id,
      categoria_quarto_id: CATEGORIA,
      check_in: '2026-12-01',
      check_out: '2026-12-04',
      quantidade_adultos: 2,
      quantidade_criancas: 0,
      quantidade_pets: 0,
      valor_total: '1500.00',
      detalhamento_noites: [],
      token_publico: `token-${randomUUID()}`,
      status: 'pendente',
      lead: {
        id: 'lead-1',
        nome: 'Maria Souza',
        telefone: '11999990000',
        email: 'maria@exemplo.com',
      },
      created_at: new Date(),
      updated_at: new Date(),
      ...overrides,
    })
    orcamentos_repo.items.push(orcamento)
    return orcamento
  }

  function converter(
    orcamento_id: string,
    payload: Record<string, unknown>,
    hotel_id: string | null = HOTEL_ID
  ) {
    return app.inject({
      method: 'POST',
      url: `/orcamentos/${orcamento_id}/converter`,
      cookies: hotel_id ? { token: make_token(app, hotel_id) } : {},
      payload,
    })
  }

  describe('US1: conversão com sucesso', () => {
    it('POST /orcamentos/:id/converter responde 201 com a reserva criada', async () => {
      const orcamento = seed_orcamento()

      const response = await converter(orcamento.id, { quarto_id: quarto.id })

      expect(response.statusCode).toBe(201)
      const body = response.json()
      expect(body.codigo).toBeTruthy()
      expect(body.status).toBe('a_confirmar')
      expect(body.orcamento_id).toBe(orcamento.id)
      expect(body.valor_total).toBe('1500.00')
      expect(body.hotel_id).toBe(HOTEL_ID)
    })

    it('GET /orcamentos/:id passa a retornar aprovado com a reserva vinculada', async () => {
      const orcamento = seed_orcamento()
      const criada = await converter(orcamento.id, { quarto_id: quarto.id })
      const reserva = criada.json()

      const response = await app.inject({
        method: 'GET',
        url: `/orcamentos/${orcamento.id}`,
        cookies: { token: make_token(app, HOTEL_ID) },
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().status).toBe('aprovado')
      expect(response.json().reserva).toEqual({
        id: reserva.id,
        codigo: reserva.codigo,
      })
    })

    it('GET /orcamentos inclui reserva (null para os demais orçamentos)', async () => {
      const pendente = seed_orcamento()
      const outro = seed_orcamento()
      await converter(outro.id, { quarto_id: quarto.id })

      const response = await app.inject({
        method: 'GET',
        url: '/orcamentos',
        cookies: { token: make_token(app, HOTEL_ID) },
      })

      expect(response.statusCode).toBe(200)
      const itens = response.json().data as Array<{
        id: string
        reserva: { id: string; codigo: string } | null
      }>
      expect(itens.find(i => i.id === pendente.id)?.reserva).toBeNull()
      expect(itens.find(i => i.id === outro.id)?.reserva).toEqual({
        id: expect.any(String),
        codigo: expect.any(String),
      })
    })
  })

  describe('US2: validação e regras de bloqueio', () => {
    it('retorna 401 sem token', async () => {
      const orcamento = seed_orcamento()

      const response = await converter(
        orcamento.id,
        { quarto_id: quarto.id },
        null
      )

      expect(response.statusCode).toBe(401)
    })

    it('retorna 400 com body vazio', async () => {
      const orcamento = seed_orcamento()

      const response = await converter(orcamento.id, {})

      expect(response.statusCode).toBe(400)
    })

    it('retorna 400 quando quarto_id não é uuid', async () => {
      const orcamento = seed_orcamento()

      const response = await converter(orcamento.id, { quarto_id: 'x' })

      expect(response.statusCode).toBe(400)
    })

    it('retorna 409 sem alternativas para orçamento cancelado', async () => {
      const orcamento = seed_orcamento({ status: 'cancelado' })

      const response = await converter(orcamento.id, { quarto_id: quarto.id })

      expect(response.statusCode).toBe(409)
      expect(response.json().message).toBe(
        'Somente orçamentos pendentes ou aprovados podem ser convertidos em reserva.'
      )
      expect(response.json().alternativas).toBeUndefined()
      expect(reservas_repo.items).toHaveLength(0)
    })

    it('retorna 409 para orçamento já convertido', async () => {
      const orcamento = seed_orcamento()
      await converter(orcamento.id, { quarto_id: quarto.id })

      const response = await converter(orcamento.id, { quarto_id: quarto.id })

      expect(response.statusCode).toBe(409)
      expect(reservas_repo.items).toHaveLength(1)
    })

    it('retorna 409 com alternativas quando a suíte está ocupada', async () => {
      const orcamento = seed_orcamento()
      await criar_quarto(HOTEL_ID, '102')
      await reservas_repo.create({
        hotel_id: HOTEL_ID,
        codigo: 'RES-0099',
        titular_nome: 'Outro',
        quarto_id: quarto.id,
        regime_alimentacao_id: regime.id,
        check_in: '2026-12-02',
        check_out: '2026-12-03',
        quantidade_adultos: 1,
        valor_total: '500.00',
        detalhamento_diarias: [],
        token_fnrh: 'tok-ocupada',
      })

      const response = await converter(orcamento.id, { quarto_id: quarto.id })

      expect(response.statusCode).toBe(409)
      expect(response.json().message).toBe(
        'A suíte selecionada já possui reserva no período informado.'
      )
      expect(Array.isArray(response.json().alternativas)).toBe(true)
    })

    it('retorna 400 para check-in no passado', async () => {
      const orcamento = seed_orcamento({
        check_in: '2026-11-23',
        check_out: '2026-11-25',
      })

      const response = await converter(orcamento.id, { quarto_id: quarto.id })

      expect(response.statusCode).toBe(400)
      expect(response.json().message).toBe(
        'Não é possível converter um orçamento com check-in no passado.'
      )
    })

    it('retorna 400 para suíte de outra categoria', async () => {
      const orcamento = seed_orcamento()
      const outra = await criar_quarto(HOTEL_ID, '201', 'cat-standard')

      const response = await converter(orcamento.id, { quarto_id: outra.id })

      expect(response.statusCode).toBe(400)
      expect(response.json().message).toBe(
        'A suíte selecionada não pertence à categoria do orçamento.'
      )
    })

    it('retorna 404 para orçamento inexistente', async () => {
      const response = await converter(randomUUID(), { quarto_id: quarto.id })

      expect(response.statusCode).toBe(404)
      expect(response.json().message).toBe('Orçamento não encontrado.')
    })
  })

  describe('US3: orçamento convertido bloqueado', () => {
    async function seed_convertido() {
      const orcamento = seed_orcamento()
      await converter(orcamento.id, { quarto_id: quarto.id })
      return orcamento
    }

    it('PUT /orcamentos/:id retorna 409 para orçamento convertido', async () => {
      const orcamento = await seed_convertido()

      const response = await app.inject({
        method: 'PUT',
        url: `/orcamentos/${orcamento.id}`,
        cookies: { token: make_token(app, HOTEL_ID) },
        payload: { observacoes: 'alterar' },
      })

      expect(response.statusCode).toBe(409)
      expect(response.json().message).toBe(
        'Orçamentos convertidos em reserva não podem ser alterados.'
      )
    })

    it('DELETE /orcamentos/:id retorna 409 para orçamento convertido', async () => {
      const orcamento = await seed_convertido()

      const response = await app.inject({
        method: 'DELETE',
        url: `/orcamentos/${orcamento.id}`,
        cookies: { token: make_token(app, HOTEL_ID) },
      })

      expect(response.statusCode).toBe(409)
      expect(response.json().message).toMatch(
        /^Este orçamento foi convertido na reserva .+ e não pode ser excluído\.$/
      )
      expect(orcamentos_repo.items.some(o => o.id === orcamento.id)).toBe(true)
    })

    it('PUT com status convertido em orçamento pendente retorna 400', async () => {
      const orcamento = seed_orcamento()

      const response = await app.inject({
        method: 'PUT',
        url: `/orcamentos/${orcamento.id}`,
        cookies: { token: make_token(app, HOTEL_ID) },
        payload: { status: 'convertido' },
      })

      expect(response.statusCode).toBe(400)
    })

    it('GET /orcamentos?status=convertido retorna 400 (status inexistente)', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/orcamentos?status=convertido',
        cookies: { token: make_token(app, HOTEL_ID) },
      })

      expect(response.statusCode).toBe(400)
    })

    it('GET /orcamentos?status=aprovado lista o orçamento convertido', async () => {
      const convertido = await seed_convertido()
      seed_orcamento()

      const response = await app.inject({
        method: 'GET',
        url: '/orcamentos?status=aprovado',
        cookies: { token: make_token(app, HOTEL_ID) },
      })

      expect(response.statusCode).toBe(200)
      const itens = response.json().data as Array<{
        id: string
        status: string
      }>
      expect(itens).toHaveLength(1)
      expect(itens[0].id).toBe(convertido.id)
      expect(itens[0].status).toBe('aprovado')
    })

    it('GET /orcamentos/publico/:token de orçamento convertido retorna 200 com status aprovado', async () => {
      const convertido = await seed_convertido()
      const stored = orcamentos_repo.items.find(o => o.id === convertido.id)

      const response = await app.inject({
        method: 'GET',
        url: `/orcamentos/publico/${stored?.token_publico}`,
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().status).toBe('aprovado')
    })
  })

  describe('status aprovado só é alcançado pela conversão', () => {
    function atualizar(
      orcamento_id: string,
      payload: Record<string, unknown>,
      hotel_id = HOTEL_ID
    ) {
      return app.inject({
        method: 'PUT',
        url: `/orcamentos/${orcamento_id}`,
        cookies: { token: make_token(app, hotel_id) },
        payload,
      })
    }

    it('PUT com status aprovado em orçamento pendente retorna 400 e mantém pendente', async () => {
      const orcamento = seed_orcamento()

      const response = await atualizar(orcamento.id, { status: 'aprovado' })

      expect(response.statusCode).toBe(400)
      const stored = await orcamentos_repo.find_by_id(orcamento.id, HOTEL_ID)
      expect(stored?.status).toBe('pendente')
    })

    it.each([
      'cancelado',
      'expirado',
      'pendente',
    ])('PUT com status %s continua permitido em orçamento pendente', async status => {
      const orcamento = seed_orcamento()

      const response = await atualizar(orcamento.id, { status })

      expect(response.statusCode).toBe(200)
      const stored = await orcamentos_repo.find_by_id(orcamento.id, HOTEL_ID)
      expect(stored?.status).toBe(status)
    })

    it('PUT sem status edita outros campos de orçamento pendente', async () => {
      const orcamento = seed_orcamento()

      const response = await atualizar(orcamento.id, {
        observacoes: 'Chegada tardia',
      })

      expect(response.statusCode).toBe(200)
      const stored = await orcamentos_repo.find_by_id(orcamento.id, HOTEL_ID)
      expect(stored?.status).toBe('pendente')
      expect(stored?.observacoes).toBe('Chegada tardia')
    })

    it('converter continua disponível para orçamento aprovado legado', async () => {
      const orcamento = seed_orcamento({ status: 'aprovado' })

      const response = await converter(orcamento.id, { quarto_id: quarto.id })

      expect(response.statusCode).toBe(201)
      const stored = await orcamentos_repo.find_by_id(orcamento.id, HOTEL_ID)
      expect(stored?.status).toBe('aprovado')
    })

    it('depois de convertido, PUT com status aprovado não altera o orçamento', async () => {
      const orcamento = seed_orcamento()
      await converter(orcamento.id, { quarto_id: quarto.id })

      const response = await atualizar(orcamento.id, { status: 'aprovado' })

      expect([400, 409]).toContain(response.statusCode)
      const stored = await orcamentos_repo.find_by_id(orcamento.id, HOTEL_ID)
      expect(stored?.status).toBe('aprovado')
    })

    it('isolamento: JWT do hotel B recebe 404 ao editar orçamento do hotel A e nada muda', async () => {
      const orcamento = seed_orcamento()

      const response = await atualizar(
        orcamento.id,
        { status: 'cancelado' },
        OUTRO_HOTEL
      )

      expect(response.statusCode).toBe(404)
      const stored = await orcamentos_repo.find_by_id(orcamento.id, HOTEL_ID)
      expect(stored?.status).toBe('pendente')
    })
  })

  describe('titular vinculado ao cadastro (Rev. 1, CA15-CA17)', () => {
    /** Guest with every FNRH personal field but no address (incomplete). */
    async function seed_guest_without_address(hotel_id = HOTEL_ID) {
      const guest = await guests_repo.create(hotel_id, {
        nome_completo: 'Maria Souza Cadastro',
        tipo_documento: 'cpf',
        numero_documento: '52998224725',
        data_nascimento: '1990-05-20',
        nacionalidade: 'Brasileira',
        sexo: 'F',
        profissao: 'Engenheira',
        telefone: '11888887777',
        email: 'cadastro@exemplo.com',
      })
      return guest
    }

    async function guests_of(hotel_id: string) {
      const { data } = await guests_repo.list(hotel_id, {
        pagina: 1,
        limite: 50,
      })
      return data
    }

    it('com hospede_id: grava só a posição 1 via sistema e devolve as demais virtuais (CA15)', async () => {
      const guest = await seed_guest_without_address()
      const orcamento = seed_orcamento({ hospede_id: guest.id })

      const response = await converter(orcamento.id, { quarto_id: quarto.id })

      expect(response.statusCode).toBe(201)
      const { hospedes } = response.json()
      expect(hospedes).toHaveLength(2)
      expect(hospedes[0]).toMatchObject({
        posicao: 1,
        hospede_id: guest.id,
        preenchido_por: 'sistema',
        preenchido_em: new Date(guest.updated_at).toISOString(),
        nome_completo: 'Maria Souza Cadastro',
      })
      expect(hospedes[1]).toMatchObject({
        posicao: 2,
        id: null,
        hospede_id: null,
      })
      expect(hospedes_repo.items).toHaveLength(1)
    })

    it('cadastro sem endereço (incompleto): posição 1 pendente via sistema (CA15, Rev. 2)', async () => {
      const guest = await seed_guest_without_address()
      const orcamento = seed_orcamento({ hospede_id: guest.id })

      const response = await converter(orcamento.id, { quarto_id: quarto.id })

      expect(response.json().hospedes[0]).toMatchObject({
        ficha_status: 'pendente',
        preenchido_por: 'sistema',
      })
    })

    it('sem hospede_id e sem cadastro: cria o hóspede do lead, posição 1 pendente sem preenchido_por (CA16)', async () => {
      const orcamento = seed_orcamento()

      const response = await converter(orcamento.id, { quarto_id: quarto.id })

      expect(response.statusCode).toBe(201)
      const [created] = await guests_of(HOTEL_ID)
      expect(created).toMatchObject({
        nome_completo: 'Maria Souza',
        telefone: '11999990000',
        email: 'maria@exemplo.com',
      })
      expect(response.json().hospedes[0]).toMatchObject({
        hospede_id: created.id,
        ficha_status: 'pendente',
        preenchido_por: null,
      })
    })

    it('hóspede de outro hotel com o mesmo contato do lead nunca é vinculado (CA17)', async () => {
      const other = await guests_repo.create(OUTRO_HOTEL, {
        nome_completo: 'Outro Hotel',
        telefone: '11999990000',
        email: 'maria@exemplo.com',
      })
      const orcamento = seed_orcamento()

      const response = await converter(orcamento.id, { quarto_id: quarto.id })

      expect(response.statusCode).toBe(201)
      const [created] = await guests_of(HOTEL_ID)
      expect(response.json().hospedes[0].hospede_id).toBe(created.id)
      expect(response.json().hospedes[0].hospede_id).not.toBe(other.id)
    })

    it('404 quando o orçamento aponta para hóspede de outro hotel e nada é criado (RNF01)', async () => {
      const other = await seed_guest_without_address(OUTRO_HOTEL)
      const orcamento = seed_orcamento({ hospede_id: other.id })

      const response = await converter(orcamento.id, { quarto_id: quarto.id })

      expect(response.statusCode).toBe(404)
      expect(response.json()).toEqual({ message: 'Hóspede não encontrado.' })
      expect(reservas_repo.items).toHaveLength(0)
      expect(hospedes_repo.items).toHaveLength(0)
    })
  })

  describe('US4: isolamento entre hotéis', () => {
    it('JWT do hotel B recebe 404 ao converter orçamento do hotel 123 e nada é criado', async () => {
      const orcamento = seed_orcamento()
      const quarto_b = await criar_quarto(OUTRO_HOTEL, '101')

      const response = await converter(
        orcamento.id,
        { quarto_id: quarto_b.id },
        OUTRO_HOTEL
      )

      expect(response.statusCode).toBe(404)
      expect(reservas_repo.items).toHaveLength(0)
      const stored = await orcamentos_repo.find_by_id(orcamento.id, HOTEL_ID)
      expect(stored?.status).toBe('pendente')
    })

    it('ignora hotel_id enviado no body e usa o hotel do JWT', async () => {
      const orcamento = seed_orcamento()

      const response = await converter(orcamento.id, {
        quarto_id: quarto.id,
        hotel_id: OUTRO_HOTEL,
      })

      expect(response.statusCode).toBe(201)
      expect(reservas_repo.items).toHaveLength(1)
      expect(reservas_repo.items[0].hotel_id).toBe(HOTEL_ID)
    })

    it('retorna 400 quando a suíte pertence a outro hotel', async () => {
      const orcamento = seed_orcamento()
      const quarto_b = await criar_quarto(OUTRO_HOTEL, '101')

      const response = await converter(orcamento.id, { quarto_id: quarto_b.id })

      expect(response.statusCode).toBe(400)
      expect(response.json().message).toBe('Suíte (quarto) não encontrada.')
      expect(reservas_repo.items).toHaveLength(0)
    })
  })
})
