import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Quarto } from '@/core/entities/quarto'
import type { RegimeAlimentacao } from '@/core/entities/regime_alimentacao'
import { User } from '@/core/entities/user'
import {
  DiscountInvalidError,
  DiscountLimitExceededError,
} from '@/core/errors/discount_errors'
import {
  ReservaConflitoError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import { TarifarioSemCoberturaError } from '@/core/errors/tarifario_errors'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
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
import { ResolveDiscountPolicyUseCase } from '@/core/usecases/auth/resolve_discount_policy_use_case'
import { ConsultarDisponibilidadeUseCase } from './consultar_disponibilidade_use_case'
import { CriarReservaUseCase } from './criar_reserva_use_case'

describe('CriarReservaUseCase & ConsultarDisponibilidadeUseCase', () => {
  let reservas_repo: InMemoryReservaRepository
  let hospedes_repo: InMemoryReservaHospedeRepository
  let quartos_repo: InMemoryQuartoRepository
  let regimes_repo: InMemoryRegimeAlimentacaoRepository
  let tarifarios_repo: InMemoryTarifarioRepository
  let disponibilidade_use_case: ConsultarDisponibilidadeUseCase
  let use_case: CriarReservaUseCase

  const hotel_id = 'hotel-123'
  const categoria_id = 'cat-luxo'
  let regime: RegimeAlimentacao
  let quarto1: Quarto
  let quarto2: Quarto

  beforeEach(async () => {
    hospedes_repo = new InMemoryReservaHospedeRepository()
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    quartos_repo = new InMemoryQuartoRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()

    disponibilidade_use_case = new ConsultarDisponibilidadeUseCase(
      reservas_repo,
      quartos_repo,
      tarifarios_repo
    )

    use_case = new CriarReservaUseCase(
      reservas_repo,
      hospedes_repo,
      quartos_repo,
      regimes_repo,
      tarifarios_repo,
      undefined,
      undefined,
      disponibilidade_use_case
    )

    regime = await regimes_repo.create({
      hotel_id,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })

    quarto1 = await quartos_repo.create({
      hotel_id,
      categoria_id,
      identificacao: '101',
      limite_hospedes: 3,
      camas: [{ tipo: 'casal', quantidade: 1 }],
    })

    quarto2 = await quartos_repo.create({
      hotel_id,
      categoria_id,
      identificacao: '102',
      limite_hospedes: 4,
      camas: [{ tipo: 'casal', quantidade: 2 }],
    })

    // Cadastrar tarifário de 2026-12-01 até 2026-12-10 (R$ 250,00 por noite)
    await tarifarios_repo.create({
      hotel_id,
      categoria_quarto_ids: [categoria_id],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifário Padrão Luxo',
      valor_diaria: '250.00',
      datas: [
        '2026-12-01',
        '2026-12-02',
        '2026-12-03',
        '2026-12-04',
        '2026-12-05',
        '2026-12-06',
        '2026-12-07',
      ],
      ativo: true,
    })
  })

  it('deve cadastrar uma reserva com sucesso, congelando tarifas e criando posições de hóspedes', async () => {
    const reserva = await use_case.execute({
      hotel_id,
      titular_nome: 'Carlos Silva',
      titular_telefone: '11999998888',
      titular_email: 'carlos@exemplo.com',
      quarto_id: quarto1.id,
      regime_alimentacao_id: regime.id,
      check_in: '2026-12-01',
      check_out: '2026-12-04', // 3 noites
      quantidade_adultos: 2,
      quantidade_criancas: 1, // 3 pessoas
    })

    expect(reserva.id).toBeDefined()
    expect(reserva.codigo).toBe('FR-000001')
    expect(reserva.status).toBe('a_confirmar')
    expect(reserva.valor_total).toBe('750.00') // 3 x 250
    expect(reserva.detalhamento_diarias).toHaveLength(3)
    expect(reserva.token_fnrh).toBeDefined()
    expect(reserva.token_fnrh.length).toBeGreaterThan(20)

    expect(reserva.hospedes).toHaveLength(3)
    expect(reserva.hospedes?.[0].posicao).toBe(1)
    expect(reserva.hospedes?.[0].nome_completo).toBe('Carlos Silva')
    expect(reserva.hospedes?.[0].ficha_status).toBe('pendente')

    expect(reserva.hospedes?.[1].posicao).toBe(2)
    expect(reserva.hospedes?.[1].nome_completo).toBeNull()

    expect(reserva.hospedes?.[2].posicao).toBe(3)
    expect(reserva.hospedes?.[2].nome_completo).toBeNull()
  })

  it('deve rejeitar reserva com check-out anterior ou igual ao check-in', async () => {
    await expect(
      use_case.execute({
        hotel_id,
        titular_nome: 'Carlos',
        quarto_id: quarto1.id,
        regime_alimentacao_id: regime.id,
        check_in: '2026-12-03',
        check_out: '2026-12-01',
        quantidade_adultos: 1,
      })
    ).rejects.toThrow(ReservaValidationError)
  })

  it('deve rejeitar reserva se quantidade de pessoas exceder a capacidade do quarto', async () => {
    await expect(
      use_case.execute({
        hotel_id,
        titular_nome: 'Carlos',
        quarto_id: quarto1.id, // limite 3
        regime_alimentacao_id: regime.id,
        check_in: '2026-12-01',
        check_out: '2026-12-03',
        quantidade_adultos: 3,
        quantidade_criancas: 1, // total 4 > 3
      })
    ).rejects.toThrow(ReservaValidationError)
  })

  it('deve rejeitar reserva se não houver cobertura de tarifa para o período', async () => {
    await expect(
      use_case.execute({
        hotel_id,
        titular_nome: 'Carlos',
        quarto_id: quarto1.id,
        regime_alimentacao_id: regime.id,
        check_in: '2026-12-05',
        check_out: '2026-12-10', // faltam tarifas para 07 a 10
        quantidade_adultos: 2,
      })
    ).rejects.toThrow(TarifarioSemCoberturaError)
  })

  it('deve bloquear reserva em conflito e sugerir quartos alternativos disponíveis', async () => {
    // 1. Criar primeira reserva no quarto 101 de 01 a 04
    await use_case.execute({
      hotel_id,
      titular_nome: 'Primeiro Hóspede',
      quarto_id: quarto1.id,
      regime_alimentacao_id: regime.id,
      check_in: '2026-12-01',
      check_out: '2026-12-04',
      quantidade_adultos: 2,
    })

    // 2. Tentar reservar o mesmo quarto 101 com datas sobrepostas (02 a 05)
    let erro_conflito: ReservaConflitoError | null = null
    try {
      await use_case.execute({
        hotel_id,
        titular_nome: 'Segundo Hóspede',
        quarto_id: quarto1.id,
        regime_alimentacao_id: regime.id,
        check_in: '2026-12-02',
        check_out: '2026-12-05',
        quantidade_adultos: 2,
      })
    } catch (err) {
      if (err instanceof ReservaConflitoError) {
        erro_conflito = err
      }
    }

    expect(erro_conflito).not.toBeNull()
    expect(erro_conflito?.alternativas).toBeDefined()
    // O quarto 102 está livre e com tarifa vigente para o período
    expect(
      erro_conflito?.alternativas.some(a => a.quarto_id === quarto2.id)
    ).toBe(true)
  })

  it('não deve considerar conflito quando o check-in de uma reserva é no mesmo dia do check-out da outra', async () => {
    // 1. Reserva no quarto 101 de 01 a 03
    await use_case.execute({
      hotel_id,
      titular_nome: 'Primeiro',
      quarto_id: quarto1.id,
      regime_alimentacao_id: regime.id,
      check_in: '2026-12-01',
      check_out: '2026-12-03',
      quantidade_adultos: 2,
    })

    // 2. Segunda reserva no quarto 101 entrando em 03 e saindo em 05 (mesmo dia do check-out anterior)
    const segunda = await use_case.execute({
      hotel_id,
      titular_nome: 'Segundo',
      quarto_id: quarto1.id,
      regime_alimentacao_id: regime.id,
      check_in: '2026-12-03',
      check_out: '2026-12-05',
      quantidade_adultos: 2,
    })

    expect(segunda.id).toBeDefined()
  })

  it('deve listar quartos disponíveis com cálculo de valor', async () => {
    const disponiveis = await disponibilidade_use_case.execute({
      hotel_id,
      check_in: '2026-12-01',
      check_out: '2026-12-03', // 2 noites x 250 = 500
      regime_alimentacao_id: regime.id,
      pessoas: 2,
    })

    expect(disponiveis).toHaveLength(2)
    expect(disponiveis[0].valor_total).toBe('500.00')
    expect(disponiveis[1].valor_total).toBe('500.00')
  })

  describe('contato do titular na ficha FNRH (posição 1)', () => {
    const base = () => ({
      hotel_id,
      titular_nome: 'Carlos Silva',
      quarto_id: quarto1.id,
      regime_alimentacao_id: regime.id,
      check_in: '2026-12-01',
      check_out: '2026-12-03',
      quantidade_adultos: 2,
      quantidade_criancas: 0,
    })

    async function criar_e_capturar(extra: Record<string, unknown>) {
      const spy = vi.spyOn(hospedes_repo, 'create_many')
      const reserva = await use_case.execute({ ...base(), ...extra })
      const criados = spy.mock.calls[0][0] as unknown as Array<
        Record<string, unknown>
      >
      return { reserva, criados }
    }

    it('semeia telefone e e-mail do titular na posição 1', async () => {
      const { criados } = await criar_e_capturar({
        titular_telefone: '11999998888',
        titular_email: 'carlos@exemplo.com',
      })

      expect(criados[0]).toMatchObject({
        posicao: 1,
        nome_completo: 'Carlos Silva',
        telefone: '11999998888',
        email: 'carlos@exemplo.com',
      })
    })

    it('usa a mesma normalização gravada na reserva (trim)', async () => {
      const { reserva, criados } = await criar_e_capturar({
        titular_telefone: ' 11999998888 ',
        titular_email: ' carlos@exemplo.com ',
      })

      expect(reserva.titular_telefone).toBe('11999998888')
      expect(criados[0]).toMatchObject({
        telefone: reserva.titular_telefone,
        email: reserva.titular_email,
      })
    })

    it('semeia null quando telefone e e-mail não foram informados', async () => {
      const { criados } = await criar_e_capturar({})

      expect(criados[0].telefone ?? null).toBeNull()
      expect(criados[0].email ?? null).toBeNull()
      expect(criados[0]).toHaveProperty('telefone', null)
      expect(criados[0]).toHaveProperty('email', null)
    })

    it('não semeia contato nas demais posições', async () => {
      const { criados } = await criar_e_capturar({
        titular_telefone: '11999998888',
        titular_email: 'carlos@exemplo.com',
      })

      expect(criados).toHaveLength(2)
      expect(criados[1].posicao).toBe(2)
      expect(criados[1].telefone ?? null).toBeNull()
      expect(criados[1].email ?? null).toBeNull()
    })

    it('não propaga o contato para hóspedes de reserva de outro hotel', async () => {
      const outro_hotel = 'hotel-999'
      const quarto_b = await quartos_repo.create({
        hotel_id: outro_hotel,
        categoria_id,
        identificacao: '201',
        limite_hospedes: 3,
        camas: [{ tipo: 'casal', quantidade: 1 }],
      })

      await expect(
        use_case.execute({
          ...base(),
          quarto_id: quarto_b.id,
          titular_telefone: '11999998888',
          titular_email: 'carlos@exemplo.com',
        })
      ).rejects.toThrow(ReservaValidationError)
      expect(hospedes_repo.items).toHaveLength(0)
    })
  })
})

/**
 * Spec 042: pets, per-night / general discounts and discount limit.
 *
 * Assumed wiring (see QA report): the discount collaborators are injected as the
 * LAST (9th) constructor parameter of CriarReservaUseCase.
 */
describe('CriarReservaUseCase - pets, descontos e limite (spec 042)', () => {
  const hotel_id = 'hotel-123'
  const other_hotel_id = 'hotel-outro'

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
  let quartos_repo: InMemoryQuartoRepository
  let config_repo: InMemoryHotelConfiguracaoRepository
  let group_repo: InMemoryGroupRepository
  let user_repo: InMemoryUserRepository
  let authorization: DiscountAuthorizationService
  let use_case: CriarReservaUseCase
  let regime_id: string
  let quarto_id: string
  let common_id: string
  let master_id: string
  let unlimited_id: string
  let without_group_id: string

  function seed_user(grupos_ids: string | null, hotel = hotel_id) {
    const id = crypto.randomUUID()
    user_repo.seed(
      new User({
        id,
        hotel_id: hotel,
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
    const hospedes_repo = new InMemoryReservaHospedeRepository()
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    quartos_repo = new InMemoryQuartoRepository()
    const regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    const tarifarios_repo = new InMemoryTarifarioRepository()
    config_repo = new InMemoryHotelConfiguracaoRepository()
    group_repo = new InMemoryGroupRepository()
    user_repo = new InMemoryUserRepository()
    authorization = new DiscountAuthorizationService(new FakeTokenSigner())

    config_repo.seedHotel({ id: hotel_id, aceita_pets: true })
    config_repo.seedHotel({ id: other_hotel_id, aceita_pets: true })

    use_case = new CriarReservaUseCase(
      reservas_repo,
      hospedes_repo,
      quartos_repo,
      regimes_repo,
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

    const regime = await regimes_repo.create({
      hotel_id,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })
    regime_id = regime.id
    const quarto = await quartos_repo.create({
      hotel_id,
      categoria_id: 'cat-luxo',
      identificacao: '101',
      limite_hospedes: 4,
      camas: [{ tipo: 'casal', quantidade: 1 }],
    })
    quarto_id = quarto.id
    await tarifarios_repo.create({
      hotel_id,
      categoria_quarto_ids: ['cat-luxo'],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifário Padrão Luxo',
      valor_diaria: '250.00',
      datas: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'],
      ativo: true,
    })

    const g_limited = await group_repo.create({
      hotel_id,
      grupo: 'Recepção',
      discount_limit: 10,
    })
    const g_master = await group_repo.create({
      hotel_id,
      grupo: 'Gerência',
      master: 'S',
    })
    const g_unlimited = await group_repo.create({
      hotel_id,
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
      hotel_id,
      user_id: master_id,
      titular_nome: 'Carlos Silva',
      quarto_id,
      regime_alimentacao_id: regime_id,
      check_in: '2026-12-01',
      check_out: '2026-12-04', // 3 noites x 250,00 = 750,00
      quantidade_adultos: 2,
      ...overrides,
    })
  }

  describe('pets (US1)', () => {
    it('rejects quantidade_pets > 0 when the hotel does not accept pets and stores nothing', async () => {
      config_repo.seedHotel({ id: hotel_id, aceita_pets: false })

      await expect(criar({ quantidade_pets: 1 })).rejects.toThrow(/pet/i)
      expect(reservas_repo.items).toHaveLength(0)
    })

    it('accepts quantidade_pets > 0 when the hotel accepts pets', async () => {
      const reserva = await criar({ quantidade_pets: 2 })

      expect(reserva.id).toBeDefined()
      expect(reservas_repo.items).toHaveLength(1)
    })

    it('accepts quantidade_pets = 0 when the hotel does not accept pets', async () => {
      config_repo.seedHotel({ id: hotel_id, aceita_pets: false })

      await expect(criar({ quantidade_pets: 0 })).resolves.toBeDefined()
    })

    it('uses only the configuration of the JWT hotel (other hotel accepting pets does not help)', async () => {
      config_repo.seedHotel({ id: hotel_id, aceita_pets: false })
      config_repo.seedHotel({ id: other_hotel_id, aceita_pets: true })

      await expect(criar({ quantidade_pets: 1 })).rejects.toThrow(/pet/i)
    })
  })

  describe('descontos (US2/US3)', () => {
    it('recomputes the gross from tariffs, ignoring values sent by the client', async () => {
      const reserva = await criar({
        valor_total: '1.00',
        gross_total: '1.00',
      })

      expect(reserva.gross_total).toBe('750.00')
      expect(reserva.valor_total).toBe('750.00')
    })

    it('applies the per-night percentage and persists bruto, percentual and liquido per night', async () => {
      const reserva = await criar({
        daily_discounts: [{ data: '2026-12-02', discount_percentage: 10 }],
      })

      const nights = reserva.detalhamento_diarias
      expect(nights.map(n => n.net_value)).toEqual([
        '250.00',
        '225.00',
        '250.00',
      ])
      expect(nights.map(n => n.gross_value)).toEqual([
        '250.00',
        '250.00',
        '250.00',
      ])
      expect(nights.map(n => Number(n.discount_percentage))).toEqual([0, 10, 0])
      expect(reserva.gross_total).toBe('750.00')
      expect(reserva.discount_total).toBe('25.00')
      expect(reserva.valor_total).toBe('725.00')
    })

    it('applies a general percentage to every night and records the discount type', async () => {
      const reserva = await criar({
        general_discount: { type: 'percentual', value: 10 },
      })

      expect(
        reserva.detalhamento_diarias.map(n => Number(n.discount_percentage))
      ).toEqual([10, 10, 10])
      expect(reserva.discount_type).toBe('percentual')
      expect(Number(reserva.discount_value)).toBe(10)
      expect(reserva.valor_total).toBe('675.00')
    })

    it('distributes a general R$ discount proportionally (R$ 75,00 on R$ 750,00 = 10% each)', async () => {
      const reserva = await criar({
        general_discount: { type: 'valor', value: 75 },
      })

      expect(
        reserva.detalhamento_diarias.map(n => Number(n.discount_percentage))
      ).toEqual([10, 10, 10])
      expect(reserva.discount_type).toBe('valor')
      expect(Number(reserva.discount_value)).toBe(75)
      expect(reserva.discount_total).toBe('75.00')
      expect(reserva.valor_total).toBe('675.00')
    })

    it('keeps the net total equal to the sum of nightly net values (remainder on the last night)', async () => {
      const reserva = await criar({
        general_discount: { type: 'valor', value: 10 },
      })

      const soma = reserva.detalhamento_diarias.reduce(
        (acc, n) => acc + Math.round(Number(n.net_value) * 100),
        0
      )
      expect(reserva.discount_total).toBe('10.00')
      expect(reserva.valor_total).toBe('740.00')
      expect(soma).toBe(74000)
    })

    it('accepts a 100% discount (net total 0.00) for an unlimited user', async () => {
      const reserva = await criar({
        general_discount: { type: 'percentual', value: 100 },
      })

      expect(reserva.valor_total).toBe('0.00')
    })

    it('rejects a R$ discount greater than the gross total and stores nothing', async () => {
      await expect(
        criar({ general_discount: { type: 'valor', value: 750.01 } })
      ).rejects.toThrow(DiscountInvalidError)
      expect(reservas_repo.items).toHaveLength(0)
    })

    it('rejects a discount for a date that is not a night of the stay', async () => {
      await expect(
        criar({
          daily_discounts: [{ data: '2026-12-10', discount_percentage: 5 }],
        })
      ).rejects.toThrow(DiscountInvalidError)
      expect(reservas_repo.items).toHaveLength(0)
    })

    it('stores the coupon on the reservation without monetary effect', async () => {
      const reserva = await criar({ cupom_desconto: 'VERAO2026' })

      expect(reserva.coupon_code).toBe('VERAO2026')
      expect(reserva.valor_total).toBe('750.00')
    })

    it('does not allow hotel B to book (or price) a suite of hotel A (tenant isolation)', async () => {
      await expect(
        criar({
          hotel_id: other_hotel_id,
          general_discount: { type: 'percentual', value: 10 },
        })
      ).rejects.toThrow(ReservaValidationError)
      expect(reservas_repo.items).toHaveLength(0)
    })
  })

  describe('limite de desconto (US5/US6)', () => {
    async function issue_token(
      overrides: Partial<{
        hotel_id: string
        requester_id: string
        master_id: string
      }> = {}
    ) {
      return authorization.issue({
        hotel_id,
        requester_id: common_id,
        master_id,
        ...overrides,
      }).token
    }

    it('rejects a discount above the limit without token (DiscountLimitExceededError) and stores nothing', async () => {
      await expect(
        criar({
          user_id: common_id,
          general_discount: { type: 'percentual', value: 25 },
        })
      ).rejects.toThrow(DiscountLimitExceededError)
      expect(reservas_repo.items).toHaveLength(0)
    })

    it('allows a discount exactly at the limit without token', async () => {
      const reserva = await criar({
        user_id: common_id,
        general_discount: { type: 'percentual', value: 10 },
      })

      expect(reserva.valor_total).toBe('675.00')
    })

    it('rejects a single night above the limit even when the general discount is zero', async () => {
      await expect(
        criar({
          user_id: common_id,
          daily_discounts: [{ data: '2026-12-01', discount_percentage: 10.01 }],
        })
      ).rejects.toThrow(DiscountLimitExceededError)
    })

    it('compares R$ discounts by their effective percentage (R$ 75,00 = 10% allowed, R$ 100,00 rejected)', async () => {
      await expect(
        criar({
          user_id: common_id,
          general_discount: { type: 'valor', value: 75 },
        })
      ).resolves.toBeDefined()
      await expect(
        criar({
          user_id: common_id,
          general_discount: { type: 'valor', value: 100 },
        })
      ).rejects.toThrow(DiscountLimitExceededError)
    })

    it('treats a user without groups as limit 0', async () => {
      await expect(
        criar({
          user_id: without_group_id,
          general_discount: { type: 'percentual', value: 1 },
        })
      ).rejects.toThrow(DiscountLimitExceededError)
    })

    it('accepts a valid token and stores the authorizing master user id', async () => {
      const reserva = await criar({
        user_id: common_id,
        general_discount: { type: 'percentual', value: 25 },
        discount_authorization_token: await issue_token(),
      })

      expect(reserva.valor_total).toBe('562.50')
      expect(reserva.discount_authorized_by_id).toBe(master_id)
    })

    it('does not record an authorizer when no token was needed', async () => {
      const reserva = await criar({
        user_id: common_id,
        general_discount: { type: 'percentual', value: 5 },
      })

      expect(reserva.discount_authorized_by_id ?? null).toBeNull()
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
      expect(reservas_repo.items).toHaveLength(0)
    })

    it('rejects a token issued for another hotel (tenant isolation)', async () => {
      const token = await issue_token({ hotel_id: other_hotel_id })

      await expect(
        criar({
          user_id: common_id,
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: token,
        })
      ).rejects.toThrow(DiscountLimitExceededError)
    })

    it('rejects a token issued for another requester', async () => {
      const token = await issue_token({ requester_id: without_group_id })

      await expect(
        criar({
          user_id: common_id,
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: token,
        })
      ).rejects.toThrow(DiscountLimitExceededError)
    })

    it('rejects a malformed token', async () => {
      await expect(
        criar({
          user_id: common_id,
          general_discount: { type: 'percentual', value: 25 },
          discount_authorization_token: 'lixo',
        })
      ).rejects.toThrow(DiscountLimitExceededError)
    })

    it('does not require a token for a master user (any discount)', async () => {
      const reserva = await criar({
        user_id: master_id,
        general_discount: { type: 'percentual', value: 90 },
      })

      expect(reserva.valor_total).toBe('75.00')
    })

    it('does not require a token for a user with unlimited permission', async () => {
      const reserva = await criar({
        user_id: unlimited_id,
        general_discount: { type: 'percentual', value: 90 },
      })

      expect(reserva.valor_total).toBe('75.00')
    })
  })
})
