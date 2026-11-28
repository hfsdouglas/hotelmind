import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { User } from '@/core/entities/user'
import {
  DiscountInvalidError,
  DiscountLimitExceededError,
} from '@/core/errors/discount_errors'
import { ReservaNotFoundError } from '@/core/errors/reserva_errors'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { InMemoryHotelConfiguracaoRepository } from '@/core/repositories/hotels/in-memory/in_memory_hotel_configuracao_repository'
import { InMemoryQuartoRepository } from '@/core/repositories/quartos/in-memory/in_memory_quarto_repository'
import { InMemoryRegimeAlimentacaoRepository } from '@/core/repositories/regimes_alimentacao/in-memory/in_memory_regime_alimentacao_repository'
import {
  InMemoryReservaHospedeRepository,
  InMemoryReservaRepository,
} from '@/core/repositories/reservas/in-memory/in_memory_reserva_repository'
import { InMemoryTarifarioRepository } from '@/core/repositories/tarifarios/in-memory/in_memory_tarifario_repository'
import { InMemoryUserRepository } from '@/core/repositories/users/in-memory/in_memory_user_repository'
import { DiscountAuthorizationService } from '@/core/services/discount_authorization_service'
import { ReservaStatusService } from '@/core/services/reserva_status_service'
import { ResolveDiscountPolicyUseCase } from '@/core/usecases/auth/resolve_discount_policy_use_case'
import { CriarReservaUseCase } from './criar_reserva_use_case'
import { EditarReservaUseCase } from './editar_reserva_use_case'

/**
 * Spec 042 for EditarReservaUseCase.
 * Assumed wiring: discount collaborators are the LAST (10th) constructor
 * parameter of EditarReservaUseCase; the requester goes in `user_id`.
 */
describe('EditarReservaUseCase - pets, descontos e limite (spec 042)', () => {
  const HOTEL = 'hotel-123'
  const OTHER_HOTEL = 'hotel-outro'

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

  let reservas_repo: InMemoryReservaRepository
  let config_repo: InMemoryHotelConfiguracaoRepository
  let authorization: DiscountAuthorizationService
  let editar: EditarReservaUseCase
  let reserva_id: string
  let common_id: string
  let master_id: string
  let unlimited_id: string

  beforeEach(async () => {
    const guests_repo = new InMemoryGuestRepository()
    const hospedes_repo = new InMemoryReservaHospedeRepository(
      undefined,
      guests_repo
    )
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    const quartos_repo = new InMemoryQuartoRepository()
    const regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    const tarifarios_repo = new InMemoryTarifarioRepository()
    const group_repo = new InMemoryGroupRepository()
    const user_repo = new InMemoryUserRepository()
    config_repo = new InMemoryHotelConfiguracaoRepository()
    config_repo.seedHotel({ id: HOTEL, aceita_pets: true })
    authorization = new DiscountAuthorizationService(new FakeTokenSigner())

    editar = new EditarReservaUseCase(
      reservas_repo,
      hospedes_repo,
      quartos_repo,
      regimes_repo,
      tarifarios_repo,
      undefined,
      undefined,
      undefined,
      undefined,
      {
        hotel_configuration_repo: config_repo,
        resolve_policy: new ResolveDiscountPolicyUseCase(group_repo, user_repo),
        authorization_service: authorization,
      }
    )

    const regime = await regimes_repo.create({
      hotel_id: HOTEL,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })
    const quarto = await quartos_repo.create({
      hotel_id: HOTEL,
      categoria_id: 'cat-luxo',
      identificacao: '101',
      limite_hospedes: 4,
      camas: [{ tipo: 'casal', quantidade: 1 }],
    })
    await tarifarios_repo.create({
      hotel_id: HOTEL,
      categoria_quarto_ids: ['cat-luxo'],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifário Padrão Luxo',
      valor_diaria: '250.00',
      datas: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'],
      ativo: true,
    })

    const reserva = await new CriarReservaUseCase(
      reservas_repo,
      hospedes_repo,
      quartos_repo,
      regimes_repo,
      tarifarios_repo,
      undefined,
      undefined,
      undefined,
      undefined,
      guests_repo
    ).execute({
      hotel_id: HOTEL,
      titular_nome: 'Carlos Silva',
      quarto_id: quarto.id,
      regime_alimentacao_id: regime.id,
      check_in: '2026-12-01',
      check_out: '2026-12-04',
      quantidade_adultos: 2,
    })
    reserva_id = reserva.id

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
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function edit_with(
    dados: Record<string, unknown>,
    overrides: { user_id?: string; hotel_id?: string } = {}
  ) {
    return editar.execute({
      reserva_id,
      hotel_id: overrides.hotel_id ?? HOTEL,
      user_id: overrides.user_id ?? master_id,
      dados,
    })
  }

  async function stored_value() {
    return (await reservas_repo.find_by_id(reserva_id, HOTEL))?.valor_total
  }

  it('rejects quantidade_pets > 0 when the hotel does not accept pets', async () => {
    config_repo.seedHotel({ id: HOTEL, aceita_pets: false })

    await expect(edit_with({ quantidade_pets: 1 })).rejects.toThrow(/pet/i)
  })

  it('accepts quantidade_pets > 0 when the hotel accepts pets', async () => {
    await expect(edit_with({ quantidade_pets: 1 })).resolves.toBeDefined()
  })

  it('applies the per-night percentage recomputing the gross from tariffs', async () => {
    const updated = await edit_with({
      daily_discounts: [{ data: '2026-12-02', discount_percentage: 10 }],
    })

    expect(updated.gross_total).toBe('750.00')
    expect(updated.detalhamento_diarias.map(n => n.net_value)).toEqual([
      '250.00',
      '225.00',
      '250.00',
    ])
    expect(updated.valor_total).toBe('725.00')
  })

  it('applies a general R$ discount and stores the coupon', async () => {
    const updated = await edit_with({
      general_discount: { type: 'valor', value: 75 },
      cupom_desconto: 'VERAO2026',
    })

    expect(updated.discount_type).toBe('valor')
    expect(updated.valor_total).toBe('675.00')
    expect(updated.coupon_code).toBe('VERAO2026')
  })

  it('rejects a R$ discount greater than the gross and leaves the reservation unchanged', async () => {
    await expect(
      edit_with({ general_discount: { type: 'valor', value: 750.01 } })
    ).rejects.toThrow(DiscountInvalidError)
    expect(await stored_value()).toBe('750.00')
  })

  it('rejects a discount above the limit without token and leaves the reservation unchanged', async () => {
    await expect(
      edit_with(
        { general_discount: { type: 'percentual', value: 25 } },
        { user_id: common_id }
      )
    ).rejects.toThrow(DiscountLimitExceededError)
    expect(await stored_value()).toBe('750.00')
  })

  it('allows a discount exactly at the limit without token', async () => {
    const updated = await edit_with(
      { general_discount: { type: 'percentual', value: 10 } },
      { user_id: common_id }
    )

    expect(updated.valor_total).toBe('675.00')
  })

  it('accepts a valid token and stores the authorizing master user id', async () => {
    const { token } = authorization.issue({
      hotel_id: HOTEL,
      requester_id: common_id,
      master_id,
    })

    const updated = await edit_with(
      {
        general_discount: { type: 'percentual', value: 25 },
        discount_authorization_token: token,
      },
      { user_id: common_id }
    )

    expect(updated.valor_total).toBe('562.50')
    expect(updated.discount_authorized_by_id).toBe(master_id)
  })

  it('rejects an expired token', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-26T12:00:00.000Z'))
    const { token } = authorization.issue({
      hotel_id: HOTEL,
      requester_id: common_id,
      master_id,
    })
    vi.advanceTimersByTime(5 * 60 * 1000 + 1)

    await expect(
      edit_with(
        {
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: token,
        },
        { user_id: common_id }
      )
    ).rejects.toThrow(DiscountLimitExceededError)
  })

  it('rejects a token issued for another hotel or another requester', async () => {
    const outro_hotel = authorization.issue({
      hotel_id: OTHER_HOTEL,
      requester_id: common_id,
      master_id,
    }).token
    const other_user = authorization.issue({
      hotel_id: HOTEL,
      requester_id: unlimited_id,
      master_id,
    }).token

    for (const token of [outro_hotel, other_user]) {
      await expect(
        edit_with(
          {
            general_discount: { type: 'percentual', value: 25 },
            discount_authorization_token: token,
          },
          { user_id: common_id }
        )
      ).rejects.toThrow(DiscountLimitExceededError)
    }
  })

  it.each([
    ['master', () => master_id],
    ['unlimited-permission', () => unlimited_id],
  ])('does not require a token for a %s user', async (_label, user) => {
    const updated = await edit_with(
      { general_discount: { type: 'percentual', value: 90 } },
      { user_id: user() }
    )

    expect(updated.valor_total).toBe('75.00')
  })

  it('does not let hotel B edit the discount of a reservation of hotel A (tenant isolation)', async () => {
    await expect(
      edit_with(
        { general_discount: { type: 'percentual', value: 50 } },
        { hotel_id: OTHER_HOTEL }
      )
    ).rejects.toThrow(ReservaNotFoundError)
    expect(await stored_value()).toBe('750.00')
  })
  describe('preservação e limpeza de descontos (edição)', () => {
    it('preserves saved discounts, gross and authorizer when no discounts are sent', async () => {
      const saved = await edit_with({
        general_discount: { type: 'valor', value: 75 },
        cupom_desconto: 'VERAO2026',
      })

      const updated = await edit_with({ titular_nome: 'Carlos Souza' })

      expect(updated.titular_nome).toBe('Carlos Souza')
      expect(updated.discount_type).toBe('valor')
      expect(Number(updated.discount_value)).toBe(75)
      expect(updated.discount_total).toBe(saved.discount_total)
      expect(updated.valor_total).toBe('675.00')
      expect(updated.detalhamento_diarias).toEqual(saved.detalhamento_diarias)
    })

    it('clears every discount when daily_discounts is [] and general_discount is null', async () => {
      await edit_with({
        general_discount: { type: 'percentual', value: 10 },
      })

      const updated = await edit_with({
        daily_discounts: [],
        general_discount: null,
      })

      expect(updated.discount_total).toBe('0.00')
      expect(updated.discount_type).toBeNull()
      expect(updated.discount_value).toBeNull()
      expect(updated.valor_total).toBe('750.00')
      expect(updated.discount_authorized_by_id).toBeNull()
    })

    it('returns OK for a saved discount above the user limit without a token when it is not changed', async () => {
      const { token } = authorization.issue({
        hotel_id: HOTEL,
        requester_id: common_id,
        master_id,
      })
      const saved = await edit_with(
        {
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: token,
        },
        { user_id: common_id }
      )
      expect(saved.discount_authorized_by_id).toBe(master_id)

      const updated = await edit_with(
        { titular_nome: 'Carlos Souza' },
        { user_id: common_id }
      )

      expect(updated.valor_total).toBe('562.50')
      expect(updated.discount_authorized_by_id).toBe(master_id)
    })

    it('does not clear the discounts of hotel A when hotel B sends [] / null (tenant isolation)', async () => {
      await edit_with({ general_discount: { type: 'valor', value: 75 } })

      await expect(
        edit_with(
          { daily_discounts: [], general_discount: null },
          { hotel_id: OTHER_HOTEL }
        )
      ).rejects.toThrow(ReservaNotFoundError)
      expect(await stored_value()).toBe('675.00')
    })
  })
})

describe('EditarReservaUseCase - instante de check-in realizado (CA04)', () => {
  const HOTEL = 'hotel-edit-ci'
  const OTHER_HOTEL = 'hotel-edit-ci-outro'
  const CHECK_IN_AT = new Date('2026-11-28T15:30:00.000Z')

  let reservas_repo: InMemoryReservaRepository
  let editar: EditarReservaUseCase
  let quarto_id: string
  let regime_id: string

  beforeEach(async () => {
    const hospedes_repo = new InMemoryReservaHospedeRepository(
      undefined,
      new InMemoryGuestRepository()
    )
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    const quartos_repo = new InMemoryQuartoRepository()
    const regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    const tarifarios_repo = new InMemoryTarifarioRepository()

    editar = new EditarReservaUseCase(
      reservas_repo,
      hospedes_repo,
      quartos_repo,
      regimes_repo,
      tarifarios_repo,
      undefined,
      undefined,
      new ReservaStatusService(),
      undefined,
      undefined,
      () => CHECK_IN_AT
    )

    const regime = await regimes_repo.create({
      hotel_id: HOTEL,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })
    regime_id = regime.id
    const quarto = await quartos_repo.create({
      hotel_id: HOTEL,
      categoria_id: 'cat-luxo',
      identificacao: '101',
      limite_hospedes: 4,
      camas: [{ tipo: 'casal', quantidade: 1 }],
    })
    quarto_id = quarto.id
  })

  async function create_reserva(status: 'a_confirmar' | 'confirmada') {
    return reservas_repo.create({
      hotel_id: HOTEL,
      codigo: 'RES-0201',
      titular_nome: 'Carlos Silva',
      quarto_id,
      regime_alimentacao_id: regime_id,
      check_in: '2026-11-28',
      check_out: '2026-11-30',
      quantidade_adultos: 2,
      valor_total: '500.00',
      detalhamento_diarias: [],
      token_fnrh: 'token-edit-ci-1234567890abcdef',
      status,
    })
  }

  it('grava check_in_realizado_em com o instante do relógio quando o body muda o status para check_in', async () => {
    const reserva = await create_reserva('confirmada')

    const result = await editar.execute({
      reserva_id: reserva.id,
      hotel_id: HOTEL,
      dados: { status: 'check_in' },
    })

    expect(result.status).toBe('check_in')
    expect(result.check_in_realizado_em).toEqual(CHECK_IN_AT)
    expect(result.check_out_realizado_em).toBeNull()
    const stored = await reservas_repo.find_by_id(reserva.id, HOTEL)
    expect(stored?.check_in_realizado_em).toEqual(CHECK_IN_AT)
  })

  it('grava check_in_realizado_em ao fazer check-in de reserva a_confirmar pela edição', async () => {
    const reserva = await create_reserva('a_confirmar')

    const result = await editar.execute({
      reserva_id: reserva.id,
      hotel_id: HOTEL,
      dados: { status: 'check_in' },
    })

    expect(result.check_in_realizado_em).toEqual(CHECK_IN_AT)
  })

  it('não preenche os instantes quando a edição troca para confirmada', async () => {
    const reserva = await create_reserva('a_confirmar')

    const result = await editar.execute({
      reserva_id: reserva.id,
      hotel_id: HOTEL,
      dados: { status: 'confirmada' },
    })

    expect(result.status).toBe('confirmada')
    expect(result.check_in_realizado_em).toBeNull()
    expect(result.check_out_realizado_em).toBeNull()
  })

  it('não preenche os instantes quando a edição não muda o status', async () => {
    const reserva = await create_reserva('confirmada')

    const result = await editar.execute({
      reserva_id: reserva.id,
      hotel_id: HOTEL,
      dados: { observacoes: 'Chegada tarde' },
    })

    expect(result.check_in_realizado_em).toBeNull()
    expect(result.check_out_realizado_em).toBeNull()
  })

  it('não grava check_in_realizado_em quando outro hotel edita o status (isolamento)', async () => {
    const reserva = await create_reserva('confirmada')

    await expect(
      editar.execute({
        reserva_id: reserva.id,
        hotel_id: OTHER_HOTEL,
        dados: { status: 'check_in' },
      })
    ).rejects.toThrow(ReservaNotFoundError)

    const stored = await reservas_repo.find_by_id(reserva.id, HOTEL)
    expect(stored?.status).toBe('confirmada')
    expect(stored?.check_in_realizado_em).toBeNull()
  })
})
