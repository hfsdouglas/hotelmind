import fastifyCookie from '@fastify/cookie'
import { fastifyJwt } from '@fastify/jwt'
import type { HotelTemaPublico } from '@hotelmind/contracts'
import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Orcamento } from '@/core/entities/orcamento'
import { User } from '@/core/entities/user'
import { InMemoryCategoriaQuartoRepository } from '@/core/repositories/categorias_quartos/in-memory/in_memory_categoria_quarto_repository'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { InMemoryHotelConfiguracaoRepository } from '@/core/repositories/hotels/in-memory/in_memory_hotel_configuracao_repository'
import { InMemoryLeadRepository } from '@/core/repositories/leads/in-memory/in_memory_lead_repository'
import { InMemoryOrcamentoRepository } from '@/core/repositories/orcamentos/in-memory/in_memory_orcamento_repository'
import { InMemoryParceiroComercialRepository } from '@/core/repositories/parceiros_comerciais/in-memory/in_memory_parceiro_comercial_repository'
import { InMemoryRegimeAlimentacaoRepository } from '@/core/repositories/regimes_alimentacao/in-memory/in_memory_regime_alimentacao_repository'
import { InMemoryTarifarioRepository } from '@/core/repositories/tarifarios/in-memory/in_memory_tarifario_repository'
import { InMemoryUserRepository } from '@/core/repositories/users/in-memory/in_memory_user_repository'
import authPlugin from '@/plugins/auth_plugin'
import { orcamentos_routes } from './orcamentos_routes'

const HOTEL_ID = 'hotel-123'
const TEST_SECRET = 'test-jwt-secret-xyz'

let orcamentos_repo: InMemoryOrcamentoRepository
let leads_repo: InMemoryLeadRepository
let regimes_repo: InMemoryRegimeAlimentacaoRepository
let categorias_repo: InMemoryCategoriaQuartoRepository
let tarifarios_repo: InMemoryTarifarioRepository
let parceiros_repo: InMemoryParceiroComercialRepository
let config_repo: InMemoryHotelConfiguracaoRepository
let group_repo: InMemoryGroupRepository
let user_repo: InMemoryUserRepository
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
      sub: `user-${hotel_id}`,
      user: {
        hotelId: hotel_id,
        nomecompleto: 'Gestor Hotel',
        email: `gestor@${hotel_id}.com`,
      },
    },
    { expiresIn: '1h' }
  )
}

describe('Orcamentos Routes', () => {
  let app: FastifyInstance

  beforeEach(async () => {
    orcamentos_repo = new InMemoryOrcamentoRepository()
    leads_repo = new InMemoryLeadRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    categorias_repo = new InMemoryCategoriaQuartoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()
    parceiros_repo = new InMemoryParceiroComercialRepository()

    app = await build_app()
  })

  it('GET /orcamentos/publico/:token returns public view data without authentication', async () => {
    // 1. Criar lead
    const lead = await leads_repo.create({
      hotel_id: HOTEL_ID,
      nome: 'Carlos Santos',
      telefone: '11988889999',
      email: 'carlos@exemplo.com',
    })

    // 2. Criar regime
    const regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'Meia Pensão',
      cor_pulseira: '#10B981',
      ativo: true,
    })

    // 3. Criar categoria
    const cat = await categorias_repo.create({
      hotel_id: HOTEL_ID,
      nome: 'Bangalô Vista Mar',
      status: 'S',
    })

    // 4. Criar orçamento
    const orcamento = await orcamentos_repo.create({
      hotel_id: HOTEL_ID,
      lead_id: lead.id,
      regime_alimentacao_id: regime.id,
      categoria_quarto_id: cat.id,
      check_in: '2026-12-10',
      check_out: '2026-12-13',
      quantidade_adultos: 2,
      quantidade_criancas: 0,
      quantidade_pets: 0,
      valor_total: '900.00',
      detalhamento_noites: [
        {
          data: '2026-12-10',
          tarifario_id: 't1',
          tarifario_nome: 'Padrão',
          valor_diaria: '300.00',
        },
        {
          data: '2026-12-11',
          tarifario_id: 't1',
          tarifario_nome: 'Padrão',
          valor_diaria: '300.00',
        },
        {
          data: '2026-12-12',
          tarifario_id: 't1',
          tarifario_nome: 'Padrão',
          valor_diaria: '300.00',
        },
      ],
      token_publico: 'public-token-1234567890abcdef',
    })

    // 5. Consultar endpoint público SEM TOKEN JWT
    const response = await app.inject({
      method: 'GET',
      url: `/orcamentos/publico/${orcamento.token_publico}`,
    })

    expect(response.statusCode).toBe(200)
    const body = response.json()
    expect(body.token_publico).toBe(orcamento.token_publico)
    expect(body.total_noites).toBe(3)
    expect(body.valor_total).toBe('900.00')
    expect(body.status).toBe('pendente')
    expect(body.detalhamento_noites).toHaveLength(3)
  })

  describe('GET /orcamentos/publico/:token tema do hotel', () => {
    type TemaArmazenado = HotelTemaPublico & {
      id: string
      hotel_id: string
      logo_escuro: string | null
      favicon: string | null
    }

    const CHAVES_TEMA_PUBLICO = [
      'cor_destaque',
      'cor_fundo',
      'cor_primaria',
      'cor_secundaria',
      'cor_superficie',
      'cor_texto_principal',
      'cor_texto_secundario',
      'logo_principal',
    ]

    function make_tema(
      hotel_id: string,
      overrides: Partial<TemaArmazenado> = {}
    ): TemaArmazenado {
      return {
        id: `tema-${hotel_id}`,
        hotel_id,
        logo_principal: 'data:image/png;base64,AAAA',
        logo_escuro: 'data:image/png;base64,ESCURO',
        favicon: 'data:image/png;base64,FAVICON',
        cor_primaria: '#7c3aed',
        cor_secundaria: '#64748b',
        cor_fundo: '#fff7ed',
        cor_superficie: '#ffffff',
        cor_texto_principal: '#0f172a',
        cor_texto_secundario: '#475569',
        cor_destaque: '#f59e0b',
        ...overrides,
      }
    }

    function push_orcamento_publico(
      token: string,
      hotel_id: string,
      tema?: TemaArmazenado | null
    ) {
      orcamentos_repo.items.push(
        new Orcamento({
          id: `orc-${token}`,
          hotel_id,
          lead_id: 'lead-1',
          regime_alimentacao_id: 'regime-1',
          categoria_quarto_id: 'cat-1',
          check_in: '2026-12-10',
          check_out: '2026-12-13',
          quantidade_adultos: 2,
          quantidade_criancas: 0,
          quantidade_pets: 0,
          valor_total: '900.00',
          detalhamento_noites: [],
          token_publico: token,
          status: 'pendente',
          hotel: {
            id: hotel_id,
            nome_fantasia: `Hotel ${hotel_id}`,
            ...(tema === undefined ? {} : { tema }),
          },
          created_at: new Date('2026-11-01T10:00:00.000Z'),
          updated_at: new Date('2026-11-01T10:00:00.000Z'),
        })
      )
    }

    it('returns the hotel theme with exactly the 8 public keys', async () => {
      push_orcamento_publico('token-tema', HOTEL_ID, make_tema(HOTEL_ID))

      const response = await app.inject({
        method: 'GET',
        url: '/orcamentos/publico/token-tema',
      })

      expect(response.statusCode).toBe(200)
      const body = response.json()
      expect(body.tema).toEqual({
        logo_principal: 'data:image/png;base64,AAAA',
        cor_primaria: '#7c3aed',
        cor_secundaria: '#64748b',
        cor_fundo: '#fff7ed',
        cor_superficie: '#ffffff',
        cor_texto_principal: '#0f172a',
        cor_texto_secundario: '#475569',
        cor_destaque: '#f59e0b',
      })
      expect(Object.keys(body.tema).sort()).toEqual(CHAVES_TEMA_PUBLICO)
    })

    it('returns tema null when the hotel has no theme', async () => {
      push_orcamento_publico('token-sem-tema', HOTEL_ID)

      const response = await app.inject({
        method: 'GET',
        url: '/orcamentos/publico/token-sem-tema',
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().tema).toBeNull()
    })

    it('never returns another hotel theme (cross-hotel isolation)', async () => {
      push_orcamento_publico(
        'token-a',
        'hotel-a',
        make_tema('hotel-a', { cor_primaria: '#7c3aed' })
      )
      push_orcamento_publico(
        'token-b',
        'hotel-b',
        make_tema('hotel-b', {
          cor_primaria: '#059669',
          logo_principal: 'data:image/png;base64,HOTELB',
        })
      )

      const response_a = await app.inject({
        method: 'GET',
        url: '/orcamentos/publico/token-a',
      })
      const response_b = await app.inject({
        method: 'GET',
        url: '/orcamentos/publico/token-b',
      })

      expect(response_a.json().tema.cor_primaria).toBe('#7c3aed')
      expect(response_a.body).not.toContain('#059669')
      expect(response_a.body).not.toContain('HOTELB')
      expect(response_b.json().tema.cor_primaria).toBe('#059669')
    })
  })

  it('GET /orcamentos/publico/:token returns 404 for unknown token', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/orcamentos/publico/token-inexistente',
    })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toHaveProperty('message')
  })

  describe('GET /orcamentos filtro por período de check-in', () => {
    async function seed(hotel_id: string, check_in: string, check_out: string) {
      const lead = await leads_repo.create({
        hotel_id,
        nome: `Lead ${check_in}`,
        telefone: '11999990000',
        email: 'lead@exemplo.com',
      })
      return orcamentos_repo.create({
        hotel_id,
        lead_id: lead.id,
        regime_alimentacao_id: 'regime-1',
        categoria_quarto_id: 'categoria-1',
        check_in,
        check_out,
        quantidade_adultos: 2,
        valor_total: '600.00',
        detalhamento_noites: [],
        token_publico: `token-${hotel_id}-${check_in}`,
      })
    }

    it('returns only quotes of the hotel whose check-in is inside the period', async () => {
      await seed(HOTEL_ID, '2026-11-30', '2026-12-02')
      const dentro = await seed(HOTEL_ID, '2026-12-10', '2026-12-12')
      await seed('outro-hotel', '2026-12-10', '2026-12-12')

      const response = await app.inject({
        method: 'GET',
        url: '/orcamentos?check_in_de=2026-12-01&check_in_ate=2026-12-31',
        cookies: { token: make_token(app, HOTEL_ID) },
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().data.map((o: { id: string }) => o.id)).toEqual([
        dentro.id,
      ])
    })

    it('returns 400 for an invalid check_in_de', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/orcamentos?check_in_de=01/12/2026',
        cookies: { token: make_token(app, HOTEL_ID) },
      })

      expect(response.statusCode).toBe(400)
    })
  })

  it('POST /orcamentos creates budget and persists lead with authentication', async () => {
    const token = make_token(app, HOTEL_ID)

    const cat = await categorias_repo.create({
      hotel_id: HOTEL_ID,
      nome: 'Suíte Standard',
      status: 'S',
    })
    tarifarios_repo.register_category(cat.id, cat.nome, 'S')

    const regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'Café da Manhã',
      cor_pulseira: '#3B82F6',
      ativo: true,
    })
    tarifarios_repo.register_regime_alimentacao(
      regime.id,
      regime.titulo,
      regime.cor_pulseira
    )

    await tarifarios_repo.create({
      hotel_id: HOTEL_ID,
      categoria_quarto_ids: [cat.id],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifa Café',
      datas: ['2026-12-05'],
      valor_diaria: '250.00',
      ativo: true,
    })

    const response = await app.inject({
      method: 'POST',
      url: '/orcamentos',
      cookies: { token },
      payload: {
        regime_alimentacao_id: regime.id,
        categoria_quarto_id: cat.id,
        check_in: '2026-12-05',
        check_out: '2026-12-06',
        quantidade_adultos: 2,
        quantidade_criancas: 0,
        quantidade_pets: 0,
        cupom_desconto: 'BLACKFRIDAY',
        lead: {
          nome: 'Fernanda Lima',
          telefone: '11977778888',
          email: 'fernanda@exemplo.com',
        },
      },
    })

    expect(response.statusCode).toBe(201)
    const body = response.json()
    expect(body.id).toBeDefined()
    expect(body.valor_total).toBe('250.00')
    expect(body.cupom_desconto).toBe('BLACKFRIDAY')
    expect(body.token_publico).toBeDefined()
  })

  it('POST /orcamentos creates budget linked to partner and calculates rates strictly for that partner', async () => {
    const token = make_token(app, HOTEL_ID)

    const parceiro = await parceiros_repo.create({
      hotel_id: HOTEL_ID,
      tipo_parceiro: 'agencia_viagens',
      tipo_pessoa: 'PJ',
      razao_social: 'Agência Corporativa Viagens Ltda',
      documento: '11222333000181',
      modelo_tarifario: 'comissionada',
      politica_faturamento: 'faturado',
      status: 'ativo',
    })

    const cat = await categorias_repo.create({
      hotel_id: HOTEL_ID,
      nome: 'Suíte Corporativa',
      status: 'S',
    })
    tarifarios_repo.register_category(cat.id, cat.nome, 'S')

    const regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'Café da Manhã',
      cor_pulseira: '#3B82F6',
      ativo: true,
    })
    tarifarios_repo.register_regime_alimentacao(
      regime.id,
      regime.titulo,
      regime.cor_pulseira
    )

    // Tarifário exclusivo do parceiro
    await tarifarios_repo.create({
      hotel_id: HOTEL_ID,
      parceiro_id: parceiro.id,
      categoria_quarto_ids: [cat.id],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifa Corporativa Acordada',
      datas: ['2026-12-05'],
      valor_diaria: '190.00',
      ativo: true,
    })

    const response = await app.inject({
      method: 'POST',
      url: '/orcamentos',
      cookies: { token },
      payload: {
        regime_alimentacao_id: regime.id,
        categoria_quarto_id: cat.id,
        parceiro_id: parceiro.id,
        check_in: '2026-12-05',
        check_out: '2026-12-06',
        quantidade_adultos: 1,
        quantidade_criancas: 0,
        quantidade_pets: 0,
        lead: {
          nome: 'Executivo Carlos',
          telefone: '11988887777',
          email: 'executivo@corporativo.com',
        },
      },
    })

    expect(response.statusCode).toBe(201)
    const body = response.json()
    expect(body.id).toBeDefined()
    expect(body.parceiro_id).toBe(parceiro.id)
    expect(body.valor_total).toBe('190.00')
    expect(body.detalhamento_noites[0].tarifario_nome).toBe(
      'Tarifa Corporativa Acordada'
    )
  })

  it('POST /orcamentos returns 400 when partner does not have coverage for dates', async () => {
    const token = make_token(app, HOTEL_ID)

    const parceiro = await parceiros_repo.create({
      hotel_id: HOTEL_ID,
      tipo_parceiro: 'agencia_viagens',
      tipo_pessoa: 'PJ',
      razao_social: 'Agência Sem Cobertura Ltda',
      documento: '33000167000101',
      modelo_tarifario: 'comissionada',
      politica_faturamento: 'faturado',
      status: 'ativo',
    })

    const cat = await categorias_repo.create({
      hotel_id: HOTEL_ID,
      nome: 'Suíte Luxo',
      status: 'S',
    })
    tarifarios_repo.register_category(cat.id, cat.nome, 'S')

    const regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'All Inclusive',
      cor_pulseira: '#10B981',
      ativo: true,
    })
    tarifarios_repo.register_regime_alimentacao(
      regime.id,
      regime.titulo,
      regime.cor_pulseira
    )

    // Apenas tarifário público existe para essa data, mas o orçamento foi solicitado com parceiro_id
    await tarifarios_repo.create({
      hotel_id: HOTEL_ID,
      parceiro_id: null,
      categoria_quarto_ids: [cat.id],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifa Pública',
      datas: ['2026-12-05'],
      valor_diaria: '300.00',
      ativo: true,
    })

    const response = await app.inject({
      method: 'POST',
      url: '/orcamentos',
      cookies: { token },
      payload: {
        regime_alimentacao_id: regime.id,
        categoria_quarto_id: cat.id,
        parceiro_id: parceiro.id,
        check_in: '2026-12-05',
        check_out: '2026-12-06',
        quantidade_adultos: 2,
        lead: {
          nome: 'Cliente Parceiro',
          telefone: '11988887777',
          email: 'cliente@parceiro.com',
        },
      },
    })

    expect(response.statusCode).toBe(400)
    expect(response.json().message).toContain('Não há tarifário ativo elegível')
  })
})

/**
 * Spec 042 - per-night discounts, per-group limit and master authorization.
 * Authorization tokens are signed with `app.jwt` using the claims hotel_id,
 * requester_id and master_id (see QA report: assumed token format).
 */
describe('Orcamentos Routes - descontos e limite (spec 042)', () => {
  const OTHER_HOTEL = 'hotel-outro'
  let app: FastifyInstance
  let categoria_id: string
  let regime_id: string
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
    orcamentos_repo = new InMemoryOrcamentoRepository()
    leads_repo = new InMemoryLeadRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    categorias_repo = new InMemoryCategoriaQuartoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()
    parceiros_repo = new InMemoryParceiroComercialRepository()
    config_repo = new InMemoryHotelConfiguracaoRepository()
    group_repo = new InMemoryGroupRepository()
    user_repo = new InMemoryUserRepository()
    config_repo.seedHotel({ id: HOTEL_ID, aceita_pets: true })
    config_repo.seedHotel({ id: OTHER_HOTEL, aceita_pets: true })

    app = await build_app()

    const cat = await categorias_repo.create({
      hotel_id: HOTEL_ID,
      nome: 'Suíte Standard',
      status: 'S',
    })
    categoria_id = cat.id
    tarifarios_repo.register_category(cat.id, cat.nome, 'S')
    const regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'Café da Manhã',
      cor_pulseira: '#3B82F6',
      ativo: true,
    })
    regime_id = regime.id
    tarifarios_repo.register_regime_alimentacao(
      regime.id,
      regime.titulo,
      regime.cor_pulseira
    )
    await tarifarios_repo.create({
      hotel_id: HOTEL_ID,
      categoria_quarto_ids: [cat.id],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifa Café',
      datas: ['2026-12-05', '2026-12-06', '2026-12-07'],
      valor_diaria: '200.00',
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

  function post_quote(
    extra: Record<string, unknown> = {},
    user_id = master_id
  ) {
    return app.inject({
      method: 'POST',
      url: '/orcamentos',
      cookies: { token: token_de(user_id) },
      payload: {
        regime_alimentacao_id: regime_id,
        categoria_quarto_id: categoria_id,
        check_in: '2026-12-05',
        check_out: '2026-12-08', // 3 noites x 200,00 = 600,00
        quantidade_adultos: 2,
        lead: {
          nome: 'Fernanda Lima',
          telefone: '11977778888',
          email: 'fernanda@exemplo.com',
        },
        ...extra,
      },
    })
  }

  describe('POST /orcamentos - payload e resposta', () => {
    it('applies the per-night discount and returns bruto, desconto and liquido per night and the totals', async () => {
      const res = await post_quote({
        daily_discounts: [{ data: '2026-12-06', discount_percentage: 10 }],
      })

      expect(res.statusCode).toBe(201)
      const body = res.json()
      expect(body.gross_total).toBe('600.00')
      expect(body.discount_total).toBe('20.00')
      expect(body.valor_total).toBe('580.00')
      expect(body.detalhamento_noites[1]).toMatchObject({
        data: '2026-12-06',
        gross_value: '200.00',
        net_value: '180.00',
      })
      expect(Number(body.detalhamento_noites[1].discount_percentage)).toBe(10)
    })

    it('applies a general R$ discount and returns discount_type', async () => {
      const res = await post_quote({
        general_discount: { type: 'valor', value: 60 },
      })

      expect(res.statusCode).toBe(201)
      expect(res.json().discount_type).toBe('valor')
      expect(res.json().valor_total).toBe('540.00')
    })

    it.each([
      [
        'percentage above 100',
        {
          daily_discounts: [{ data: '2026-12-05', discount_percentage: 100.5 }],
        },
      ],
      [
        'negative percentage',
        {
          daily_discounts: [{ data: '2026-12-05', discount_percentage: -1 }],
        },
      ],
      [
        'percentage with 3 decimals',
        {
          daily_discounts: [
            { data: '2026-12-05', discount_percentage: 10.123 },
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
    ])('returns 400 for %s and stores nothing', async (_label, extra) => {
      const res = await post_quote(extra)

      expect(res.statusCode).toBe(400)
      expect(orcamentos_repo.items).toHaveLength(0)
    })

    it('returns 422 for a R$ discount greater than the gross total', async () => {
      const res = await post_quote({
        general_discount: { type: 'valor', value: 600.01 },
      })

      expect(res.statusCode).toBe(422)
      expect(orcamentos_repo.items).toHaveLength(0)
    })

    it('returns 422 for a discount on a date outside the stay', async () => {
      const res = await post_quote({
        daily_discounts: [{ data: '2030-01-01', discount_percentage: 5 }],
      })

      expect(res.statusCode).toBe(422)
    })

    it('returns 422 for pets when the hotel does not accept pets', async () => {
      config_repo.seedHotel({ id: HOTEL_ID, aceita_pets: false })

      const res = await post_quote({ quantidade_pets: 1 })

      expect(res.statusCode).toBe(422)
      expect(orcamentos_repo.items).toHaveLength(0)
    })

    it('returns 401 without authentication', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/orcamentos',
        payload: { general_discount: { type: 'percentual', value: 10 } },
      })

      expect(res.statusCode).toBe(401)
    })
  })

  describe('POST /orcamentos - limite de desconto', () => {
    it('returns 403 DISCOUNT_LIMIT_EXCEEDED above the limit without token and stores nothing', async () => {
      const res = await post_quote(
        { general_discount: { type: 'percentual', value: 25 } },
        common_id
      )

      expect(res.statusCode).toBe(403)
      expect(res.json().code).toBe('DISCOUNT_LIMIT_EXCEEDED')
      expect(orcamentos_repo.items).toHaveLength(0)
    })

    it('returns 201 exactly at the limit without token', async () => {
      const res = await post_quote(
        { general_discount: { type: 'percentual', value: 10 } },
        common_id
      )

      expect(res.statusCode).toBe(201)
    })

    it('returns 201 with a valid token and records the authorizing master', async () => {
      const res = await post_quote(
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
      const res = await post_quote(
        {
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: 'lixo',
        },
        common_id
      )

      expect(res.statusCode).toBe(403)
    })

    it('returns 403 for a token issued for another hotel (tenant isolation)', async () => {
      const res = await post_quote(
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
      const res = await post_quote(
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
      const res = await post_quote(
        { general_discount: { type: 'percentual', value: 90 } },
        user
      )

      expect(res.statusCode).toBe(201)
      expect(res.json().valor_total).toBe('60.00')
    })
  })

  describe('PUT /orcamentos/:id', () => {
    async function create_quote_base() {
      const res = await post_quote()
      return res.json().id as string
    }

    it('applies a discount on edit and returns the recomputed totals', async () => {
      const id = await create_quote_base()

      const res = await app.inject({
        method: 'PUT',
        url: `/orcamentos/${id}`,
        cookies: { token: token_de(master_id) },
        payload: { general_discount: { type: 'percentual', value: 10 } },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().gross_total).toBe('600.00')
      expect(res.json().valor_total).toBe('540.00')
    })

    it('returns 403 DISCOUNT_LIMIT_EXCEEDED on edit above the limit without token and keeps the total', async () => {
      const id = await create_quote_base()

      const res = await app.inject({
        method: 'PUT',
        url: `/orcamentos/${id}`,
        cookies: { token: token_de(common_id) },
        payload: { general_discount: { type: 'percentual', value: 25 } },
      })

      expect(res.statusCode).toBe(403)
      expect(res.json().code).toBe('DISCOUNT_LIMIT_EXCEEDED')
      expect(
        (await orcamentos_repo.find_by_id(id, HOTEL_ID))?.valor_total
      ).toBe('600.00')
    })

    it('returns 400 for a percentage out of range on edit', async () => {
      const id = await create_quote_base()

      const res = await app.inject({
        method: 'PUT',
        url: `/orcamentos/${id}`,
        cookies: { token: token_de(master_id) },
        payload: {
          daily_discounts: [{ data: '2026-12-05', discount_percentage: 101 }],
        },
      })

      expect(res.statusCode).toBe(400)
    })

    it('keeps the saved discounts when the PUT resends the same pricing data and no discounts', async () => {
      const id = (
        await post_quote({
          daily_discounts: [{ data: '2026-12-06', discount_percentage: 10 }],
        })
      ).json().id as string

      const res = await app.inject({
        method: 'PUT',
        url: `/orcamentos/${id}`,
        cookies: { token: token_de(common_id) },
        payload: {
          regime_alimentacao_id: regime_id,
          categoria_quarto_id: categoria_id,
          check_in: '2026-12-05',
          check_out: '2026-12-08',
          quantidade_adultos: 3,
        },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().discount_total).toBe('20.00')
      expect(res.json().valor_total).toBe('580.00')
      expect(
        Number(res.json().detalhamento_noites[1].discount_percentage)
      ).toBe(10)
    })

    it('clears every discount with daily_discounts [] and general_discount null', async () => {
      const id = (
        await post_quote({
          general_discount: { type: 'percentual', value: 10 },
        })
      ).json().id as string

      const res = await app.inject({
        method: 'PUT',
        url: `/orcamentos/${id}`,
        cookies: { token: token_de(master_id) },
        payload: { daily_discounts: [], general_discount: null },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().discount_total).toBe('0.00')
      expect(res.json().discount_type).toBeNull()
      expect(res.json().valor_total).toBe('600.00')
    })

    it('returns 400 for a general_discount of an invalid type on edit', async () => {
      const id = await create_quote_base()

      const res = await app.inject({
        method: 'PUT',
        url: `/orcamentos/${id}`,
        cookies: { token: token_de(master_id) },
        payload: { general_discount: { type: 'cupom', value: 10 } },
      })

      expect(res.statusCode).toBe(400)
    })

    it('does not let hotel B clear the discounts of a quote of hotel A (tenant isolation)', async () => {
      const id = (
        await post_quote({
          general_discount: { type: 'percentual', value: 10 },
        })
      ).json().id as string

      const res = await app.inject({
        method: 'PUT',
        url: `/orcamentos/${id}`,
        cookies: { token: token_de(master_id, OTHER_HOTEL) },
        payload: { daily_discounts: [], general_discount: null },
      })

      expect(res.statusCode).toBe(404)
      expect(
        (await orcamentos_repo.find_by_id(id, HOTEL_ID))?.valor_total
      ).toBe('540.00')
    })

    it('returns 404 when hotel B tries to discount a quote of hotel A (tenant isolation)', async () => {
      const id = await create_quote_base()

      const res = await app.inject({
        method: 'PUT',
        url: `/orcamentos/${id}`,
        cookies: { token: token_de(master_id, OTHER_HOTEL) },
        payload: { general_discount: { type: 'percentual', value: 50 } },
      })

      expect(res.statusCode).toBe(404)
      expect(
        (await orcamentos_repo.find_by_id(id, HOTEL_ID))?.valor_total
      ).toBe('600.00')
    })
  })
})

/**
 * feat_guest_search_and_link (RF09, RF13, CA08, CA09, CA13): `hospede_id` on
 * POST/PUT /orcamentos. The in-memory quote repository receives the guest
 * repository to resolve `hospede { id, nome_completo }` like the Prisma include.
 */
describe('Orcamentos Routes - vínculo com hóspede (hospede_id)', () => {
  const OTHER_HOTEL = 'hotel-outro'
  const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000'
  let app: FastifyInstance
  let categoria_id: string
  let regime_id: string

  beforeEach(async () => {
    guests_repo = new InMemoryGuestRepository()
    orcamentos_repo = new InMemoryOrcamentoRepository(guests_repo)
    leads_repo = new InMemoryLeadRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    categorias_repo = new InMemoryCategoriaQuartoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()
    parceiros_repo = new InMemoryParceiroComercialRepository()
    config_repo = new InMemoryHotelConfiguracaoRepository()
    group_repo = new InMemoryGroupRepository()
    user_repo = new InMemoryUserRepository()
    config_repo.seedHotel({ id: HOTEL_ID, aceita_pets: true })
    config_repo.seedHotel({ id: OTHER_HOTEL, aceita_pets: true })

    app = await build_app()

    const cat = await categorias_repo.create({
      hotel_id: HOTEL_ID,
      nome: 'Suíte Standard',
      status: 'S',
    })
    categoria_id = cat.id
    tarifarios_repo.register_category(cat.id, cat.nome, 'S')
    const regime = await regimes_repo.create({
      hotel_id: HOTEL_ID,
      titulo: 'Café da Manhã',
      cor_pulseira: '#3B82F6',
      ativo: true,
    })
    regime_id = regime.id
    tarifarios_repo.register_regime_alimentacao(
      regime.id,
      regime.titulo,
      regime.cor_pulseira
    )
    await tarifarios_repo.create({
      hotel_id: HOTEL_ID,
      categoria_quarto_ids: [cat.id],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifa Café',
      datas: ['2026-12-05', '2026-12-06'],
      valor_diaria: '200.00',
      ativo: true,
    })
  })

  function post_quote(
    extra: Record<string, unknown> = {},
    hotel_id = HOTEL_ID
  ) {
    return app.inject({
      method: 'POST',
      url: '/orcamentos',
      cookies: { token: make_token(app, hotel_id) },
      payload: {
        regime_alimentacao_id: regime_id,
        categoria_quarto_id: categoria_id,
        check_in: '2026-12-05',
        check_out: '2026-12-07',
        quantidade_adultos: 2,
        lead: {
          nome: 'Fernanda Lima',
          telefone: '11977778888',
          email: 'fernanda@exemplo.com',
        },
        ...extra,
      },
    })
  }

  function put_quote(
    id: string,
    payload: Record<string, unknown>,
    hotel_id = HOTEL_ID
  ) {
    return app.inject({
      method: 'PUT',
      url: `/orcamentos/${id}`,
      cookies: { token: make_token(app, hotel_id) },
      payload,
    })
  }

  function seed_guest(hotel_id = HOTEL_ID, nome_completo = 'Fernanda Lima') {
    return guests_repo.create(hotel_id, { nome_completo })
  }

  describe('POST /orcamentos', () => {
    it('returns 201 with hospede_id and hospede { id, nome_completo } (CA09)', async () => {
      const guest = await seed_guest()

      const res = await post_quote({ hospede_id: guest.id })

      expect(res.statusCode).toBe(201)
      expect(res.json().hospede_id).toBe(guest.id)
      expect(res.json().hospede).toEqual({
        id: guest.id,
        nome_completo: 'Fernanda Lima',
      })
    })

    it('keeps creating the lead alongside the guest link (RF10)', async () => {
      const guest = await seed_guest()

      const res = await post_quote({ hospede_id: guest.id })

      expect(res.json().hospede_id).toBe(guest.id)
      const lead = await leads_repo.find_by_id(res.json().lead_id, HOTEL_ID)
      expect(lead?.nome).toBe('Fernanda Lima')
    })

    it('returns hospede_id null and hospede null without hospede_id (CA13)', async () => {
      const res = await post_quote()

      expect(res.statusCode).toBe(201)
      expect(res.json().hospede_id).toBeNull()
      expect(res.json().hospede ?? null).toBeNull()
    })

    it('returns 404 for a guest of another hotel and stores nothing (CA08)', async () => {
      const other = await seed_guest(OTHER_HOTEL, 'Hóspede Outro Hotel')

      const res = await post_quote({ hospede_id: other.id })

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual({ message: 'Hóspede não encontrado.' })
      expect(orcamentos_repo.items).toHaveLength(0)
    })

    it('returns 404 for an unknown guest (RF13)', async () => {
      const res = await post_quote({ hospede_id: UNKNOWN_ID })

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual({ message: 'Hóspede não encontrado.' })
    })

    it('returns 400 when hospede_id is not a uuid', async () => {
      const res = await post_quote({ hospede_id: 'abc' })

      expect(res.statusCode).toBe(400)
      expect(orcamentos_repo.items).toHaveLength(0)
    })
  })

  describe('GET /orcamentos/:id', () => {
    it('returns the linked guest of the quote', async () => {
      const guest = await seed_guest()
      const id = (await post_quote({ hospede_id: guest.id })).json().id

      const res = await app.inject({
        method: 'GET',
        url: `/orcamentos/${id}`,
        cookies: { token: make_token(app, HOTEL_ID) },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().hospede_id).toBe(guest.id)
      expect(res.json().hospede).toEqual({
        id: guest.id,
        nome_completo: 'Fernanda Lima',
      })
    })
  })

  describe('PUT /orcamentos/:id', () => {
    it('keeps the link when hospede_id is absent (CA09)', async () => {
      const guest = await seed_guest()
      const id = (await post_quote({ hospede_id: guest.id })).json().id

      const res = await put_quote(id, { observacoes: 'Chegada tarde' })

      expect(res.statusCode).toBe(200)
      expect(res.json().hospede_id).toBe(guest.id)
    })

    it('unlinks the guest when hospede_id is null (CA09)', async () => {
      const guest = await seed_guest()
      const id = (await post_quote({ hospede_id: guest.id })).json().id

      const res = await put_quote(id, { hospede_id: null })

      expect(res.statusCode).toBe(200)
      expect(res.json().hospede_id).toBeNull()
      expect(res.json().hospede ?? null).toBeNull()
    })

    it('links a guest of the same hotel and returns its name', async () => {
      const id = (await post_quote()).json().id
      const guest = await seed_guest(HOTEL_ID, 'Joana Prado')

      const res = await put_quote(id, { hospede_id: guest.id })

      expect(res.statusCode).toBe(200)
      expect(res.json().hospede).toEqual({
        id: guest.id,
        nome_completo: 'Joana Prado',
      })
    })

    it('returns 404 for a guest of another hotel and keeps the current link (CA08)', async () => {
      const guest = await seed_guest()
      const other = await seed_guest(OTHER_HOTEL, 'Hóspede Outro Hotel')
      const id = (await post_quote({ hospede_id: guest.id })).json().id

      const res = await put_quote(id, { hospede_id: other.id })

      expect(res.statusCode).toBe(404)
      expect(res.json()).toEqual({ message: 'Hóspede não encontrado.' })
      expect((await orcamentos_repo.find_by_id(id, HOTEL_ID))?.hospede_id).toBe(
        guest.id
      )
    })

    it('does not let hotel B link or unlink the guest of a quote of hotel A', async () => {
      const guest = await seed_guest()
      const id = (await post_quote({ hospede_id: guest.id })).json().id

      const res = await put_quote(id, { hospede_id: null }, OTHER_HOTEL)

      expect(res.statusCode).toBe(404)
      expect((await orcamentos_repo.find_by_id(id, HOTEL_ID))?.hospede_id).toBe(
        guest.id
      )
    })
  })
})
