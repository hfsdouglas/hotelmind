import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { User } from '@/core/entities/user'
import { GuestNotFoundError } from '@/core/errors/guest_errors'
import {
  OrcamentoConvertidoError,
  OrcamentoNotFoundError,
} from '@/core/errors/orcamento_errors'
import { InMemoryCategoriaQuartoRepository } from '@/core/repositories/categorias_quartos/in-memory/in_memory_categoria_quarto_repository'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { InMemoryHotelConfiguracaoRepository } from '@/core/repositories/hotels/in-memory/in_memory_hotel_configuracao_repository'
import { InMemoryLeadRepository } from '@/core/repositories/leads/in-memory/in_memory_lead_repository'
import { InMemoryOrcamentoRepository } from '@/core/repositories/orcamentos/in-memory/in_memory_orcamento_repository'
import { InMemoryRegimeAlimentacaoRepository } from '@/core/repositories/regimes_alimentacao/in-memory/in_memory_regime_alimentacao_repository'
import { InMemoryTarifarioRepository } from '@/core/repositories/tarifarios/in-memory/in_memory_tarifario_repository'
import { InMemoryUserRepository } from '@/core/repositories/users/in-memory/in_memory_user_repository'
import { DiscountAuthorizationService } from '@/core/services/discount_authorization_service'
import { ResolveDiscountPolicyUseCase } from '@/core/usecases/auth/resolve_discount_policy_use_case'
import { CriarOrcamentoUseCase } from './criar_orcamento_use_case'
import { EditarOrcamentoUseCase } from './editar_orcamento_use_case'

/**
 * feat_edit_daily_rates_discounts: editing a quote must only re-price when a
 * pricing key differs from the saved one, preserving saved discounts.
 */
describe('EditarOrcamentoUseCase - preservação e limpeza de descontos', () => {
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
  let authorization: DiscountAuthorizationService
  let criar: CriarOrcamentoUseCase
  let editar: EditarOrcamentoUseCase
  let categoria_id: string
  let regime_id: string
  let common_id: string
  let master_id: string

  beforeEach(async () => {
    const leads_repo = new InMemoryLeadRepository()
    orcamentos_repo = new InMemoryOrcamentoRepository()
    const regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    const categorias_repo = new InMemoryCategoriaQuartoRepository()
    const tarifarios_repo = new InMemoryTarifarioRepository()
    const config_repo = new InMemoryHotelConfiguracaoRepository()
    const group_repo = new InMemoryGroupRepository()
    const user_repo = new InMemoryUserRepository()
    authorization = new DiscountAuthorizationService(new FakeTokenSigner())
    config_repo.seedHotel({ id: HOTEL, aceita_pets: true })

    const discount_deps = {
      hotel_configuration_repo: config_repo,
      resolve_policy: new ResolveDiscountPolicyUseCase(group_repo, user_repo),
      authorization_service: authorization,
    }

    criar = new CriarOrcamentoUseCase(
      orcamentos_repo,
      leads_repo,
      regimes_repo,
      categorias_repo,
      tarifarios_repo,
      undefined,
      undefined,
      undefined,
      discount_deps
    )
    editar = new EditarOrcamentoUseCase(
      orcamentos_repo,
      regimes_repo,
      categorias_repo,
      tarifarios_repo,
      leads_repo,
      undefined,
      undefined,
      discount_deps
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
      datas: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'],
      valor_diaria: '200.00',
      ativo: true,
    })

    const seed_user = (grupos_ids: string | null) => {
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
    const g_limited = await group_repo.create({
      hotel_id: HOTEL,
      grupo: 'Recepção',
      discount_limit: 5,
    })
    const g_master = await group_repo.create({
      hotel_id: HOTEL,
      grupo: 'Gerência',
      master: 'S',
    })
    common_id = seed_user(g_limited.id)
    master_id = seed_user(g_master.id)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  async function create_saved(overrides: Record<string, unknown> = {}) {
    return criar.execute({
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
      daily_discounts: [{ data: '2026-12-02', discount_percentage: 10 }],
      ...overrides,
    })
  }

  function same_pricing_keys() {
    return {
      categoria_quarto_id: categoria_id,
      regime_alimentacao_id: regime_id,
      check_in: '2026-12-01',
      check_out: '2026-12-04',
    }
  }

  it('preserves saved daily discounts when pricing keys are resent unchanged and no discounts are sent', async () => {
    const saved = await create_saved()
    expect(saved.discount_total).toBe('20.00')

    const updated = await editar.execute({
      id: saved.id,
      hotel_id: HOTEL,
      user_id: master_id,
      ...same_pricing_keys(),
      quantidade_adultos: 3,
    })

    expect(updated.discount_total).toBe('20.00')
    expect(updated.valor_total).toBe('580.00')
    expect(
      updated.detalhamento_noites.map(n => Number(n.discount_percentage))
    ).toEqual([0, 10, 0])
  })

  it('preserves the general discount and the authorizing master when pricing keys are unchanged', async () => {
    const saved = await create_saved({
      daily_discounts: undefined,
      general_discount: { type: 'valor', value: 60 },
    })

    const updated = await editar.execute({
      id: saved.id,
      hotel_id: HOTEL,
      user_id: master_id,
      ...same_pricing_keys(),
      observacoes: 'cliente VIP',
    })

    expect(updated.discount_type).toBe('valor')
    expect(Number(updated.discount_value)).toBe(60)
    expect(updated.discount_total).toBe('60.00')
    expect(updated.discount_authorized_by_id).toBe(
      saved.discount_authorized_by_id
    )
  })

  it('clears every discount when daily_discounts is [] and general_discount is null', async () => {
    const saved = await create_saved({
      daily_discounts: undefined,
      general_discount: { type: 'percentual', value: 10 },
    })

    const updated = await editar.execute({
      id: saved.id,
      hotel_id: HOTEL,
      user_id: master_id,
      daily_discounts: [],
      general_discount: null,
    })

    expect(updated.discount_total).toBe('0.00')
    expect(updated.discount_type).toBeNull()
    expect(updated.discount_value).toBeNull()
    expect(updated.valor_total).toBe('600.00')
    expect(updated.discount_authorized_by_id).toBeNull()
  })

  it('re-prices from the tariffs and drops discounts when check_in differs from the saved one', async () => {
    const saved = await create_saved()

    const updated = await editar.execute({
      id: saved.id,
      hotel_id: HOTEL,
      user_id: master_id,
      ...same_pricing_keys(),
      check_in: '2026-12-02',
    })

    expect(updated.detalhamento_noites.map(n => n.data)).toEqual([
      '2026-12-02',
      '2026-12-03',
    ])
    expect(updated.gross_total).toBe('400.00')
    expect(updated.discount_total).toBe('0.00')
    expect(updated.valor_total).toBe('400.00')
  })

  it('does not require a token for a saved discount above the user limit when it is not changed', async () => {
    const saved = await create_saved({
      user_id: common_id,
      general_discount: { type: 'percentual', value: 15 },
      daily_discounts: undefined,
      discount_authorization_token: authorization.issue({
        hotel_id: HOTEL,
        requester_id: common_id,
        master_id,
      }).token,
    })
    expect(saved.discount_authorized_by_id).toBe(master_id)

    const updated = await editar.execute({
      id: saved.id,
      hotel_id: HOTEL,
      user_id: common_id,
      ...same_pricing_keys(),
      quantidade_adultos: 3,
    })

    expect(updated.discount_type).toBe('percentual')
    expect(Number(updated.discount_value)).toBe(15)
    expect(updated.discount_total).toBe('90.00')
    expect(updated.discount_authorized_by_id).toBe(master_id)
  })

  it('throws OrcamentoNotFoundError and changes nothing when another hotel edits the quote', async () => {
    const saved = await create_saved()

    await expect(
      editar.execute({
        id: saved.id,
        hotel_id: OTHER_HOTEL,
        user_id: master_id,
        daily_discounts: [],
        general_discount: null,
      })
    ).rejects.toThrow(OrcamentoNotFoundError)

    const stored = await orcamentos_repo.find_by_id(saved.id, HOTEL)
    expect(stored?.discount_total).toBe('20.00')
  })

  it('keeps rejecting edits of converted quotes', async () => {
    const saved = await create_saved()
    await orcamentos_repo.marcar_como_convertido(saved.id, HOTEL, {
      id: 'reserva-1',
      codigo: 'R-0001',
    })

    await expect(
      editar.execute({
        id: saved.id,
        hotel_id: HOTEL,
        user_id: master_id,
        daily_discounts: [],
      })
    ).rejects.toThrow(OrcamentoConvertidoError)
  })
})

/**
 * feat_guest_search_and_link (RF09, RF13): `hospede_id` on edit — absent keeps,
 * null unlinks, uuid links (same hotel only). `IGuestRepository` is injected
 * as the last constructor argument of both use cases.
 */
describe('EditarOrcamentoUseCase - vínculo com hóspede (hospede_id)', () => {
  const HOTEL = 'hotel-1'
  const OTHER_HOTEL = 'hotel-2'

  let orcamentos_repo: InMemoryOrcamentoRepository
  let guests_repo: InMemoryGuestRepository
  let criar: CriarOrcamentoUseCase
  let editar: EditarOrcamentoUseCase
  let categoria_id: string
  let regime_id: string

  beforeEach(async () => {
    const leads_repo = new InMemoryLeadRepository()
    guests_repo = new InMemoryGuestRepository()
    orcamentos_repo = new InMemoryOrcamentoRepository()
    const regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    const categorias_repo = new InMemoryCategoriaQuartoRepository()
    const tarifarios_repo = new InMemoryTarifarioRepository()

    criar = new CriarOrcamentoUseCase(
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
    editar = new EditarOrcamentoUseCase(
      orcamentos_repo,
      regimes_repo,
      categorias_repo,
      tarifarios_repo,
      leads_repo,
      undefined,
      undefined,
      undefined,
      guests_repo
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
  })

  async function create_saved(hospede_id: string | null = null) {
    return criar.execute({
      hotel_id: HOTEL,
      categoria_quarto_id: categoria_id,
      regime_alimentacao_id: regime_id,
      check_in: '2026-12-01',
      check_out: '2026-12-04',
      quantidade_adultos: 2,
      lead: {
        nome: 'Mariana',
        telefone: '11988887777',
        email: 'm@exemplo.com',
      },
      hospede_id,
    } as Parameters<CriarOrcamentoUseCase['execute']>[0])
  }

  function edit(id: string, overrides: Record<string, unknown> = {}) {
    return editar.execute({
      id,
      hotel_id: HOTEL,
      ...overrides,
    } as Parameters<EditarOrcamentoUseCase['execute']>[0])
  }

  it('keeps the linked guest when hospede_id is absent (CA09)', async () => {
    const guest = await guests_repo.create(HOTEL, { nome_completo: 'Mariana' })
    const saved = await create_saved(guest.id)

    const updated = await edit(saved.id, { observacoes: 'cliente VIP' })

    expect(updated.hospede_id).toBe(guest.id)
  })

  it('unlinks the guest when hospede_id is null (CA09)', async () => {
    const guest = await guests_repo.create(HOTEL, { nome_completo: 'Mariana' })
    const saved = await create_saved(guest.id)

    const updated = await edit(saved.id, { hospede_id: null })

    expect(updated.hospede_id).toBeNull()
    const stored = await orcamentos_repo.find_by_id(saved.id, HOTEL)
    expect(stored?.hospede_id).toBeNull()
  })

  it('links a guest of the same hotel to a quote without link', async () => {
    const saved = await create_saved()
    const guest = await guests_repo.create(HOTEL, { nome_completo: 'Mariana' })

    const updated = await edit(saved.id, { hospede_id: guest.id })

    expect(updated.hospede_id).toBe(guest.id)
  })

  it('replaces the linked guest by another guest of the same hotel', async () => {
    const first = await guests_repo.create(HOTEL, { nome_completo: 'Mariana' })
    const second = await guests_repo.create(HOTEL, { nome_completo: 'Joana' })
    const saved = await create_saved(first.id)

    const updated = await edit(saved.id, { hospede_id: second.id })

    expect(updated.hospede_id).toBe(second.id)
  })

  it('keeps hospede_id null on quotes without link when editing other fields (CA13)', async () => {
    const saved = await create_saved()

    const updated = await edit(saved.id, { quantidade_adultos: 3 })

    expect(updated.hospede_id).toBeNull()
  })

  it('throws GuestNotFoundError for a guest of another hotel and keeps the current link (CA08)', async () => {
    const guest = await guests_repo.create(HOTEL, { nome_completo: 'Mariana' })
    const other = await guests_repo.create(OTHER_HOTEL, {
      nome_completo: 'Outro Hotel',
    })
    const saved = await create_saved(guest.id)

    await expect(edit(saved.id, { hospede_id: other.id })).rejects.toThrow(
      GuestNotFoundError
    )
    const stored = await orcamentos_repo.find_by_id(saved.id, HOTEL)
    expect(stored?.hospede_id).toBe(guest.id)
  })

  it('throws GuestNotFoundError for an unknown guest (RF13)', async () => {
    const saved = await create_saved()

    await expect(
      edit(saved.id, { hospede_id: '00000000-0000-4000-8000-000000000000' })
    ).rejects.toThrow('Hóspede não encontrado.')
  })
})
