import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { User } from '@/core/entities/user'
import { CategoriaQuartoNotFoundError } from '@/core/errors/categoria_quarto_errors'
import {
  DiscountInvalidError,
  DiscountLimitExceededError,
} from '@/core/errors/discount_errors'
import { GuestNotFoundError } from '@/core/errors/guest_errors'
import { TarifarioSemCoberturaError } from '@/core/errors/tarifario_errors'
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
import { DiscountAuthorizationService } from '@/core/services/discount_authorization_service'
import { ResolveDiscountPolicyUseCase } from '@/core/usecases/auth/resolve_discount_policy_use_case'
import { CriarLeadUseCase } from '@/core/usecases/leads/criar_lead_use_case'
import { CriarOrcamentoUseCase } from './criar_orcamento_use_case'

describe('Orcamentos & Leads Use Cases', () => {
  let leads_repo: InMemoryLeadRepository
  let orcamentos_repo: InMemoryOrcamentoRepository
  let regimes_repo: InMemoryRegimeAlimentacaoRepository
  let categorias_repo: InMemoryCategoriaQuartoRepository
  let tarifarios_repo: InMemoryTarifarioRepository
  let parceiros_repo: InMemoryParceiroComercialRepository
  let criar_lead_use_case: CriarLeadUseCase
  let criar_orcamento_use_case: CriarOrcamentoUseCase

  beforeEach(() => {
    leads_repo = new InMemoryLeadRepository()
    orcamentos_repo = new InMemoryOrcamentoRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    categorias_repo = new InMemoryCategoriaQuartoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()
    parceiros_repo = new InMemoryParceiroComercialRepository()

    criar_lead_use_case = new CriarLeadUseCase(leads_repo)
    criar_orcamento_use_case = new CriarOrcamentoUseCase(
      orcamentos_repo,
      leads_repo,
      regimes_repo,
      categorias_repo,
      tarifarios_repo,
      parceiros_repo
    )
  })

  describe('CriarLeadUseCase', () => {
    it('creates a new lead successfully', async () => {
      const lead = await criar_lead_use_case.execute({
        hotel_id: 'hotel-1',
        nome: 'João da Silva',
        telefone: '11999998888',
        email: 'joao@exemplo.com',
      })

      expect(lead.id).toBeDefined()
      expect(lead.nome).toBe('João da Silva')
      expect(lead.email).toBe('joao@exemplo.com')
    })

    it('reuses and updates existing lead if phone or email matches in the same hotel', async () => {
      const first = await criar_lead_use_case.execute({
        hotel_id: 'hotel-1',
        nome: 'João Silva',
        telefone: '11999998888',
        email: 'joao@exemplo.com',
      })

      const second = await criar_lead_use_case.execute({
        hotel_id: 'hotel-1',
        nome: 'João da Silva Santos',
        telefone: '11999998888',
        email: 'joao.novo@exemplo.com',
      })

      expect(second.id).toBe(first.id)
      expect(second.nome).toBe('João da Silva Santos')
    })
  })

  describe('CriarOrcamentoUseCase', () => {
    it('creates an orcamento calculating nights without checking room inventory availability', async () => {
      // 1. Setup categoria
      const cat = await categorias_repo.create({
        hotel_id: 'hotel-1',
        nome: 'Suíte Presidencial',
        status: 'S',
      })
      tarifarios_repo.register_category(cat.id, cat.nome, 'S')

      // 2. Setup regime
      const regime = await regimes_repo.create({
        hotel_id: 'hotel-1',
        titulo: 'Café da Manhã',
        cor_pulseira: '#3B82F6',
        ativo: true,
      })
      tarifarios_repo.register_regime_alimentacao(
        regime.id,
        regime.titulo,
        regime.cor_pulseira
      )

      // 3. Setup tarifário cobrindo o período 2026-12-01 até 2026-12-03 (2 noites)
      await tarifarios_repo.create({
        hotel_id: 'hotel-1',
        categoria_quarto_ids: [cat.id],
        regime_alimentacao_id: regime.id,
        nome: 'Tarifa Padrão Café',
        datas: ['2026-12-01', '2026-12-02'],
        valor_diaria: '350.00',
        ativo: true,
      })

      // 4. Criar orçamento com novo lead
      const orcamento = await criar_orcamento_use_case.execute({
        hotel_id: 'hotel-1',
        categoria_quarto_id: cat.id,
        regime_alimentacao_id: regime.id,
        check_in: '2026-12-01',
        check_out: '2026-12-03',
        quantidade_adultos: 2,
        quantidade_criancas: 1,
        quantidade_pets: 1,
        cupom_desconto: 'VERAO2026',
        observacoes: 'Chegada após as 20h',
        lead: {
          nome: 'Mariana Costa',
          telefone: '11988887777',
          email: 'mariana@exemplo.com',
        },
      })

      expect(orcamento.id).toBeDefined()
      expect(orcamento.lead_id).toBeDefined()
      expect(orcamento.token_publico).toHaveLength(32)
      expect(orcamento.status).toBe('pendente')
      expect(orcamento.detalhamento_noites).toHaveLength(2)
      expect(orcamento.valor_total).toBe('700.00')
      expect(orcamento.quantidade_adultos).toBe(2)
      expect(orcamento.quantidade_criancas).toBe(1)
      expect(orcamento.quantidade_pets).toBe(1)
      expect(orcamento.cupom_desconto).toBe('VERAO2026')
      expect(orcamento.parceiro_id).toBeNull()
    })

    it('US2: creates an orcamento using strictly the commercial partner rates', async () => {
      const cat = await categorias_repo.create({
        hotel_id: 'hotel-1',
        nome: 'Suítes Master',
        status: 'S',
      })
      tarifarios_repo.register_category(cat.id, cat.nome, 'S')

      const regime = await regimes_repo.create({
        hotel_id: 'hotel-1',
        titulo: 'Pensão Completa',
        cor_pulseira: '#10B981',
        ativo: true,
      })
      tarifarios_repo.register_regime_alimentacao(
        regime.id,
        regime.titulo,
        regime.cor_pulseira
      )

      const parceiro = await parceiros_repo.create({
        hotel_id: 'hotel-1',
        tipo_parceiro: 'operadora_turismo',
        tipo_pessoa: 'PJ',
        razao_social: 'CVC Brasil Operadora',
        documento: '11222333000181',
        modelo_tarifario: 'comissionada',
        politica_faturamento: 'prepago',
        status: 'ativo',
      })

      // Tarifa pública: R$ 500
      await tarifarios_repo.create({
        hotel_id: 'hotel-1',
        categoria_quarto_ids: [cat.id],
        regime_alimentacao_id: regime.id,
        parceiro_id: null,
        nome: 'Tarifa Balcão',
        datas: ['2026-12-10', '2026-12-11'],
        valor_diaria: '500.00',
        ativo: true,
      })

      // Tarifa parceiro: R$ 380
      await tarifarios_repo.create({
        hotel_id: 'hotel-1',
        categoria_quarto_ids: [cat.id],
        regime_alimentacao_id: regime.id,
        parceiro_id: parceiro.id,
        nome: 'Tarifa Negociada CVC',
        datas: ['2026-12-10', '2026-12-11'],
        valor_diaria: '380.00',
        ativo: true,
      })

      const orcamento_parceiro = await criar_orcamento_use_case.execute({
        hotel_id: 'hotel-1',
        categoria_quarto_id: cat.id,
        regime_alimentacao_id: regime.id,
        parceiro_id: parceiro.id,
        check_in: '2026-12-10',
        check_out: '2026-12-12',
        quantidade_adultos: 2,
        lead: {
          nome: 'Operador CVC',
          telefone: '11988880000',
          email: 'cvc@turismo.com',
        },
      })

      expect(orcamento_parceiro.parceiro_id).toBe(parceiro.id)
      expect(orcamento_parceiro.valor_total).toBe('760.00') // 2 noites * 380
      expect(orcamento_parceiro.detalhamento_noites[0].valor_diaria).toBe(
        '380.00'
      )
      expect(orcamento_parceiro.detalhamento_noites[0].tarifario_nome).toBe(
        'Tarifa Negociada CVC'
      )
    })

    it('US2: throws TarifarioSemCoberturaError when category has no rate plan for the partner', async () => {
      const cat = await categorias_repo.create({
        hotel_id: 'hotel-1',
        nome: 'Suíte Presidencial Sem Tarifa de Parceiro',
        status: 'S',
      })
      tarifarios_repo.register_category(cat.id, cat.nome, 'S')

      const regime = await regimes_repo.create({
        hotel_id: 'hotel-1',
        titulo: 'Café',
        cor_pulseira: '#3B82F6',
        ativo: true,
      })
      tarifarios_repo.register_regime_alimentacao(
        regime.id,
        regime.titulo,
        regime.cor_pulseira
      )

      const parceiro = await parceiros_repo.create({
        hotel_id: 'hotel-1',
        tipo_parceiro: 'empresa_corporativa',
        tipo_pessoa: 'PJ',
        razao_social: 'Vale S/A',
        documento: '33000167000101',
        modelo_tarifario: 'acordo',
        politica_faturamento: 'faturado',
        status: 'ativo',
      })

      // Cria apenas tarifa pública, sem tarifa para o parceiro Vale
      await tarifarios_repo.create({
        hotel_id: 'hotel-1',
        categoria_quarto_ids: [cat.id],
        regime_alimentacao_id: regime.id,
        parceiro_id: null,
        nome: 'Pública Balcão',
        datas: ['2026-12-10'],
        valor_diaria: '600.00',
        ativo: true,
      })

      await expect(
        criar_orcamento_use_case.execute({
          hotel_id: 'hotel-1',
          categoria_quarto_id: cat.id,
          regime_alimentacao_id: regime.id,
          parceiro_id: parceiro.id,
          check_in: '2026-12-10',
          check_out: '2026-12-11',
          quantidade_adultos: 1,
          lead: {
            nome: 'Funcionário Vale',
            telefone: '11999990000',
            email: 'vale@corp.com',
          },
        })
      ).rejects.toThrow(TarifarioSemCoberturaError)
    })
  })
})

/**
 * Spec 042: pets, per-night / general discounts and discount limit on creation.
 *
 * Assumed wiring (see QA report): discount collaborators are the LAST (9th)
 * constructor parameter of CriarOrcamentoUseCase; the requester goes in `user_id`.
 */
describe('CriarOrcamentoUseCase - pets, descontos e limite (spec 042)', () => {
  const HOTEL = 'hotel-1'
  const OTHER_HOTEL = 'hotel-2'

  class FakeTokenSigner {
    sign(
      claims: Record<string, unknown>,
      options: { expires_in_seconds: number }
    ) {
      return JSON.stringify({
        ...claims,
        exp: Date.now() + options.expires_in_seconds * 1000,
      })
    }
    verify(token: string): Record<string, unknown> {
      const claims = JSON.parse(token)
      if (claims.exp <= Date.now()) throw new Error('expired')
      return claims
    }
  }

  let orcamentos_repo: InMemoryOrcamentoRepository
  let config_repo: InMemoryHotelConfiguracaoRepository
  let group_repo: InMemoryGroupRepository
  let user_repo: InMemoryUserRepository
  let authorization: DiscountAuthorizationService
  let use_case: CriarOrcamentoUseCase
  let categoria_id: string
  let regime_id: string
  let common_id: string
  let master_id: string
  let unlimited_id: string
  let without_group_id: string

  function seed_user(grupos_ids: string | null) {
    const id = crypto.randomUUID()
    user_repo.seed(
      new User({
        id,
        hotel_id: HOTEL,
        nome_completo: 'Usuário',
        email: `${id}@teste.com`,
        senha: 'hash',
        nascimento: new Date('1990-01-01'),
        genero: 'Masculino',
        celular: '11999999999',
        cpf: '00000000000',
        grupos_ids,
      })
    )
    return id
  }

  beforeEach(async () => {
    const leads_repo = new InMemoryLeadRepository()
    orcamentos_repo = new InMemoryOrcamentoRepository()
    const regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    const categorias_repo = new InMemoryCategoriaQuartoRepository()
    const tarifarios_repo = new InMemoryTarifarioRepository()
    config_repo = new InMemoryHotelConfiguracaoRepository()
    group_repo = new InMemoryGroupRepository()
    user_repo = new InMemoryUserRepository()
    authorization = new DiscountAuthorizationService(new FakeTokenSigner())

    config_repo.seedHotel({ id: HOTEL, aceita_pets: true })
    config_repo.seedHotel({ id: OTHER_HOTEL, aceita_pets: true })

    use_case = new CriarOrcamentoUseCase(
      orcamentos_repo,
      leads_repo,
      regimes_repo,
      categorias_repo,
      tarifarios_repo,
      undefined,
      undefined,
      undefined,
      {
        hotel_configuration_repo: config_repo,
        resolve_policy: new ResolveDiscountPolicyUseCase(group_repo, user_repo),
        authorization_service: authorization,
      }
    )

    const cat = await categorias_repo.create({
      hotel_id: HOTEL,
      nome: 'Suíte',
      status: 'S',
    })
    categoria_id = cat.id
    tarifarios_repo.register_category(cat.id, cat.nome, 'S')
    const regime = await regimes_repo.create({
      hotel_id: HOTEL,
      titulo: 'Café',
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
      hotel_id: HOTEL,
      categoria_quarto_ids: [cat.id],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifa Base',
      datas: ['2026-12-01', '2026-12-02', '2026-12-03'],
      valor_diaria: '200.00',
      ativo: true,
    })

    const g_limited = await group_repo.create({
      hotel_id: HOTEL,
      grupo: 'Recepção',
      discount_limit: 10,
    })
    const g_master = await group_repo.create({
      hotel_id: HOTEL,
      grupo: 'Gerência',
      master: 'S',
    })
    const g_unlimited = await group_repo.create({
      hotel_id: HOTEL,
      grupo: 'Comercial',
      unlimited_discount_allowed: true,
    })
    common_id = seed_user(g_limited.id)
    master_id = seed_user(g_master.id)
    unlimited_id = seed_user(g_unlimited.id)
    without_group_id = seed_user(null)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function criar(overrides: Record<string, unknown> = {}) {
    return use_case.execute({
      hotel_id: HOTEL,
      user_id: master_id,
      categoria_quarto_id: categoria_id,
      regime_alimentacao_id: regime_id,
      check_in: '2026-12-01',
      check_out: '2026-12-04', // 3 noites x 200,00 = 600,00
      quantidade_adultos: 2,
      lead: {
        nome: 'Mariana',
        telefone: '11988887777',
        email: 'm@exemplo.com',
      },
      ...overrides,
    })
  }

  async function issue_token(
    overrides: Partial<{
      hotel_id: string
      requester_id: string
      master_id: string
    }> = {}
  ) {
    return authorization.issue({
      hotel_id: HOTEL,
      requester_id: common_id,
      master_id,
      ...overrides,
    }).token
  }

  describe('pets (US1)', () => {
    it('rejects quantidade_pets > 0 when the hotel does not accept pets and stores nothing', async () => {
      config_repo.seedHotel({ id: HOTEL, aceita_pets: false })

      await expect(criar({ quantidade_pets: 1 })).rejects.toThrow(/pet/i)
      expect(orcamentos_repo.items).toHaveLength(0)
    })

    it('accepts quantidade_pets > 0 when the hotel accepts pets', async () => {
      const orcamento = await criar({ quantidade_pets: 2 })

      expect(orcamento.quantidade_pets).toBe(2)
    })

    it('accepts quantidade_pets = 0 when the hotel does not accept pets', async () => {
      config_repo.seedHotel({ id: HOTEL, aceita_pets: false })

      await expect(criar({ quantidade_pets: 0 })).resolves.toBeDefined()
    })

    it('uses only the configuration of the JWT hotel', async () => {
      config_repo.seedHotel({ id: HOTEL, aceita_pets: false })
      config_repo.seedHotel({ id: OTHER_HOTEL, aceita_pets: true })

      await expect(criar({ quantidade_pets: 1 })).rejects.toThrow(/pet/i)
    })
  })

  describe('descontos (US2/US3)', () => {
    it('recomputes the gross from tariffs ignoring client values', async () => {
      const orcamento = await criar({
        valor_total: '1.00',
        gross_total: '1.00',
      })

      expect(orcamento.gross_total).toBe('600.00')
      expect(orcamento.valor_total).toBe('600.00')
    })

    it('applies the per-night percentage and persists bruto, percentual and liquido per night', async () => {
      const orcamento = await criar({
        daily_discounts: [{ data: '2026-12-02', discount_percentage: 10 }],
      })

      const nights = orcamento.detalhamento_noites
      expect(nights.map(n => n.gross_value)).toEqual([
        '200.00',
        '200.00',
        '200.00',
      ])
      expect(nights.map(n => Number(n.discount_percentage))).toEqual([0, 10, 0])
      expect(nights.map(n => n.net_value)).toEqual([
        '200.00',
        '180.00',
        '200.00',
      ])
      expect(orcamento.discount_total).toBe('20.00')
      expect(orcamento.valor_total).toBe('580.00')
    })

    it('applies a general percentage to every night', async () => {
      const orcamento = await criar({
        general_discount: { type: 'percentual', value: 10 },
      })

      expect(orcamento.discount_type).toBe('percentual')
      expect(Number(orcamento.discount_value)).toBe(10)
      expect(
        orcamento.detalhamento_noites.map(n => Number(n.discount_percentage))
      ).toEqual([10, 10, 10])
      expect(orcamento.valor_total).toBe('540.00')
    })

    it('distributes a general R$ discount proportionally (R$ 60,00 on R$ 600,00 = 10% each)', async () => {
      const orcamento = await criar({
        general_discount: { type: 'valor', value: 60 },
      })

      expect(orcamento.discount_type).toBe('valor')
      expect(Number(orcamento.discount_value)).toBe(60)
      expect(
        orcamento.detalhamento_noites.map(n => Number(n.discount_percentage))
      ).toEqual([10, 10, 10])
      expect(orcamento.discount_total).toBe('60.00')
    })

    it('keeps the net total equal to the sum of nightly net values (remainder on the last night)', async () => {
      const orcamento = await criar({
        general_discount: { type: 'valor', value: 10 },
      })

      const sum = orcamento.detalhamento_noites.reduce(
        (acc, n) => acc + Math.round(Number(n.net_value) * 100),
        0
      )
      expect(orcamento.valor_total).toBe('590.00')
      expect(sum).toBe(59000)
    })

    it('rejects a R$ discount greater than the gross total and stores nothing', async () => {
      await expect(
        criar({ general_discount: { type: 'valor', value: 600.01 } })
      ).rejects.toThrow(DiscountInvalidError)
      expect(orcamentos_repo.items).toHaveLength(0)
    })

    it('rejects a discount for a date outside the stay', async () => {
      await expect(
        criar({
          daily_discounts: [{ data: '2030-01-01', discount_percentage: 5 }],
        })
      ).rejects.toThrow(DiscountInvalidError)
      expect(orcamentos_repo.items).toHaveLength(0)
    })

    it('does not let hotel B quote with the category of hotel A (tenant isolation)', async () => {
      await expect(
        criar({
          hotel_id: OTHER_HOTEL,
          general_discount: { type: 'percentual', value: 10 },
        })
      ).rejects.toThrow(CategoriaQuartoNotFoundError)
      expect(orcamentos_repo.items).toHaveLength(0)
    })
  })

  describe('limite de desconto (US5/US6)', () => {
    it('rejects a discount above the limit without token and stores nothing', async () => {
      await expect(
        criar({
          user_id: common_id,
          general_discount: { type: 'percentual', value: 25 },
        })
      ).rejects.toThrow(DiscountLimitExceededError)
      expect(orcamentos_repo.items).toHaveLength(0)
    })

    it('allows a discount exactly at the limit without token', async () => {
      const orcamento = await criar({
        user_id: common_id,
        general_discount: { type: 'percentual', value: 10 },
      })

      expect(orcamento.valor_total).toBe('540.00')
    })

    it('compares R$ discounts by effective percentage (R$ 60,00 = 10% allowed, R$ 90,00 rejected)', async () => {
      await expect(
        criar({
          user_id: common_id,
          general_discount: { type: 'valor', value: 60 },
        })
      ).resolves.toBeDefined()
      await expect(
        criar({
          user_id: common_id,
          general_discount: { type: 'valor', value: 90 },
        })
      ).rejects.toThrow(DiscountLimitExceededError)
    })

    it('treats a user without groups as limit 0', async () => {
      await expect(
        criar({
          user_id: without_group_id,
          daily_discounts: [{ data: '2026-12-01', discount_percentage: 1 }],
        })
      ).rejects.toThrow(DiscountLimitExceededError)
    })

    it('accepts a valid token and stores the authorizing master user id', async () => {
      const orcamento = await criar({
        user_id: common_id,
        general_discount: { type: 'percentual', value: 25 },
        discount_authorization_token: await issue_token(),
      })

      expect(orcamento.valor_total).toBe('450.00')
      expect(orcamento.discount_authorized_by_id).toBe(master_id)
    })

    it('rejects an expired token', async () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date('2026-11-26T12:00:00.000Z'))
      const token = await issue_token()
      vi.advanceTimersByTime(5 * 60 * 1000 + 1)

      await expect(
        criar({
          user_id: common_id,
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: token,
        })
      ).rejects.toThrow(DiscountLimitExceededError)
    })

    it('rejects a token issued for another hotel (tenant isolation)', async () => {
      await expect(
        criar({
          user_id: common_id,
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: await issue_token({
            hotel_id: OTHER_HOTEL,
          }),
        })
      ).rejects.toThrow(DiscountLimitExceededError)
    })

    it('rejects a token issued for another requester', async () => {
      await expect(
        criar({
          user_id: common_id,
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: await issue_token({
            requester_id: without_group_id,
          }),
        })
      ).rejects.toThrow(DiscountLimitExceededError)
    })

    it.each([
      ['master', () => master_id],
      ['unlimited-permission', () => unlimited_id],
    ])('does not require a token for a %s user', async (_label, user) => {
      const orcamento = await criar({
        user_id: user(),
        general_discount: { type: 'percentual', value: 90 },
      })

      expect(orcamento.valor_total).toBe('60.00')
    })
  })
})

/**
 * feat_guest_search_and_link (RF09, RF10, RF13): the quote keeps an optional
 * link to a registered guest of the same hotel. `IGuestRepository` is injected
 * as the last constructor argument.
 */
describe('CriarOrcamentoUseCase - vínculo com hóspede (hospede_id)', () => {
  const HOTEL_A = 'hotel-1'
  const HOTEL_B = 'hotel-2'

  let orcamentos_repo: InMemoryOrcamentoRepository
  let leads_repo: InMemoryLeadRepository
  let guests_repo: InMemoryGuestRepository
  let sut: CriarOrcamentoUseCase
  let categoria_id: string
  let regime_id: string

  beforeEach(async () => {
    leads_repo = new InMemoryLeadRepository()
    guests_repo = new InMemoryGuestRepository()
    orcamentos_repo = new InMemoryOrcamentoRepository()
    const regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    const categorias_repo = new InMemoryCategoriaQuartoRepository()
    const tarifarios_repo = new InMemoryTarifarioRepository()

    sut = new CriarOrcamentoUseCase(
      orcamentos_repo,
      leads_repo,
      regimes_repo,
      categorias_repo,
      tarifarios_repo,
      undefined,
      undefined,
      undefined,
      undefined,
      guests_repo
    )

    const cat = await categorias_repo.create({
      hotel_id: HOTEL_A,
      nome: 'Suíte',
      status: 'S',
    })
    categoria_id = cat.id
    tarifarios_repo.register_category(cat.id, cat.nome, 'S')
    const regime = await regimes_repo.create({
      hotel_id: HOTEL_A,
      titulo: 'Café',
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
      hotel_id: HOTEL_A,
      categoria_quarto_ids: [cat.id],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifa Base',
      datas: ['2026-12-01', '2026-12-02'],
      valor_diaria: '200.00',
      ativo: true,
    })
  })

  function input(overrides: Record<string, unknown> = {}) {
    return {
      hotel_id: HOTEL_A,
      categoria_quarto_id: categoria_id,
      regime_alimentacao_id: regime_id,
      check_in: '2026-12-01',
      check_out: '2026-12-03',
      quantidade_adultos: 2,
      lead: {
        nome: 'Mariana Costa',
        telefone: '11988887777',
        email: 'mariana@exemplo.com',
      },
      ...overrides,
    }
  }

  it('stores hospede_id when the guest belongs to the same hotel (CA09)', async () => {
    const guest = await guests_repo.create(HOTEL_A, {
      nome_completo: 'Mariana Costa',
    })

    const orcamento = await sut.execute(input({ hospede_id: guest.id }))

    expect(orcamento.hospede_id).toBe(guest.id)
    const stored = await orcamentos_repo.find_by_id(orcamento.id, HOTEL_A)
    expect(stored?.hospede_id).toBe(guest.id)
  })

  it('keeps the lead flow: the lead is still created and linked (RF10)', async () => {
    const guest = await guests_repo.create(HOTEL_A, {
      nome_completo: 'Mariana Costa',
    })

    const orcamento = await sut.execute(input({ hospede_id: guest.id }))

    const lead = await leads_repo.find_by_id(orcamento.lead_id, HOTEL_A)
    expect(lead?.nome).toBe('Mariana Costa')
    expect(orcamento.hospede_id).toBe(guest.id)
  })

  it('stores hospede_id null when it is omitted (CA13)', async () => {
    const orcamento = await sut.execute(input())

    expect(orcamento.hospede_id).toBeNull()
  })

  it('stores hospede_id null when it is sent as null', async () => {
    const orcamento = await sut.execute(input({ hospede_id: null }))

    expect(orcamento.hospede_id).toBeNull()
  })

  it('throws GuestNotFoundError for a guest of another hotel and stores nothing (CA08)', async () => {
    const other = await guests_repo.create(HOTEL_B, {
      nome_completo: 'Hóspede Outro Hotel',
    })

    await expect(sut.execute(input({ hospede_id: other.id }))).rejects.toThrow(
      GuestNotFoundError
    )
    expect(orcamentos_repo.items).toHaveLength(0)
  })

  it('throws GuestNotFoundError for an unknown guest and stores nothing (RF13)', async () => {
    await expect(
      sut.execute(input({ hospede_id: '00000000-0000-4000-8000-000000000000' }))
    ).rejects.toThrow('Hóspede não encontrado.')
    expect(orcamentos_repo.items).toHaveLength(0)
  })
})
