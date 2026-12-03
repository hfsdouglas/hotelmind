import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Quarto } from '@/core/entities/quarto'
import type { RegimeAlimentacao } from '@/core/entities/regime_alimentacao'
import { User } from '@/core/entities/user'
import {
  DiscountInvalidError,
  DiscountLimitExceededError,
} from '@/core/errors/discount_errors'
import {
  GuestNotFoundError,
  GuestValidationError,
} from '@/core/errors/guest_errors'
import {
  ReservaConflitoError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import { TarifarioSemCoberturaError } from '@/core/errors/tarifario_errors'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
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
import { ResolveDiscountPolicyUseCase } from '@/core/usecases/auth/resolve_discount_policy_use_case'
import { ConsultarDisponibilidadeUseCase } from './consultar_disponibilidade_use_case'
import { CriarReservaUseCase } from './criar_reserva_use_case'

describe('CriarReservaUseCase & ConsultarDisponibilidadeUseCase', () => {
  let reservas_repo: InMemoryReservaRepository
  let hospedes_repo: InMemoryReservaHospedeRepository
  let guests_repo: InMemoryGuestRepository
  let guest_addresses: InMemoryGuestAddressRepository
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
    guests_repo = new InMemoryGuestRepository()
    guest_addresses = new InMemoryGuestAddressRepository()
    // Rev. 1: the pivot composes each row with the guest record + address.
    hospedes_repo = new InMemoryReservaHospedeRepository(
      guest_addresses,
      guests_repo
    )
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    quartos_repo = new InMemoryQuartoRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()

    disponibilidade_use_case = new ConsultarDisponibilidadeUseCase(
      reservas_repo,
      quartos_repo,
      tarifarios_repo
    )

    // IGuestRepository is injected as the last (10th) constructor argument.
    use_case = new CriarReservaUseCase(
      reservas_repo,
      hospedes_repo,
      quartos_repo,
      regimes_repo,
      tarifarios_repo,
      undefined,
      undefined,
      disponibilidade_use_case,
      undefined,
      guests_repo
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

    const positions = reserva.guest_positions
    expect(positions).toHaveLength(3)
    expect(positions[0].posicao).toBe(1)
    expect(positions[0].nome_completo).toBe('Carlos Silva')
    expect(positions[0].ficha_status).toBe('pendente')

    expect(positions[1].posicao).toBe(2)
    expect(positions[1].id).toBeNull()
    expect(positions[1].nome_completo).toBeNull()

    expect(positions[2].posicao).toBe(3)
    expect(positions[2].id).toBeNull()
    expect(positions[2].nome_completo).toBeNull()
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

  describe('titular (posição 1) sempre vinculado ao cadastro (Rev. 1, RF18-RF20)', () => {
    const OUTRO_HOTEL = 'hotel-999'

    const base = () => ({
      hotel_id,
      titular_nome: 'Carlos Silva',
      titular_telefone: '(11) 99999-8888',
      titular_email: 'carlos@exemplo.com',
      quarto_id: quarto1.id,
      regime_alimentacao_id: regime.id,
      check_in: '2026-12-01',
      check_out: '2026-12-03',
      quantidade_adultos: 2,
      quantidade_criancas: 1,
    })

    function criar(extra: Record<string, unknown> = {}) {
      return use_case.execute({
        ...base(),
        ...extra,
      } as Parameters<CriarReservaUseCase['execute']>[0])
    }

    /** A guest that passes FNRH `validar_cadastro` (no stay data needed). */
    async function seed_complete_guest(
      guest_hotel_id = hotel_id,
      contact: { telefone?: string; email?: string } = {}
    ) {
      const guest = await guests_repo.create(guest_hotel_id, {
        nome_completo: 'Carlos Silva Cadastro',
        tipo_documento: 'cpf',
        numero_documento: '52998224725',
        data_nascimento: '1985-03-15',
        nacionalidade: 'Brasileira',
        sexo: 'M',
        profissao: 'Advogado',
        telefone: contact.telefone ?? '11777776666',
        email: contact.email ?? 'cadastro@exemplo.com',
      })
      await guest_addresses.create(guest_hotel_id, guest.id, {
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

    /** A guest missing FNRH data (no document, birth date, address...). */
    function seed_incomplete_guest(
      contact: { telefone?: string | null; email?: string | null } = {},
      guest_hotel_id = hotel_id,
      nome_completo = 'Cadastro Incompleto'
    ) {
      return guests_repo.create(guest_hotel_id, {
        nome_completo,
        telefone: contact.telefone ?? null,
        email: contact.email ?? null,
      })
    }

    async function guests_of(hotel: string) {
      const { data } = await guests_repo.list(hotel, { pagina: 1, limite: 50 })
      return data
    }

    async function titular_of(reserva_id: string) {
      const rows = await hospedes_repo.find_by_reserva_id(hotel_id, reserva_id)
      return rows.find(r => r.posicao === 1)
    }

    describe('(a) hospede_id informado', () => {
      it('links a complete guest as preenchida by sistema at the guest updated_at (CA18)', async () => {
        const guest = await seed_complete_guest()

        const reserva = await criar({ hospede_id: guest.id })

        const titular = await titular_of(reserva.id)
        expect(titular?.hospede_id).toBe(guest.id)
        expect(titular?.ficha_status).toBe('preenchida')
        expect(titular?.preenchido_por).toBe('sistema')
        expect(titular?.preenchido_em?.toISOString()).toBe(
          new Date(guest.updated_at).toISOString()
        )
      })

      it('links an incomplete guest as pendente, still by sistema at updated_at (RF19 Rev. 2)', async () => {
        const guest = await seed_incomplete_guest({ telefone: '11777776666' })

        const reserva = await criar({ hospede_id: guest.id })

        const titular = await titular_of(reserva.id)
        expect(titular?.hospede_id).toBe(guest.id)
        expect(titular?.ficha_status).toBe('pendente')
        expect(titular?.preenchido_por).toBe('sistema')
        expect(titular?.preenchido_em?.toISOString()).toBe(
          new Date(guest.updated_at).toISOString()
        )
      })

      it('reads the personal data of position 1 from the guest record', async () => {
        const guest = await seed_complete_guest()

        const reserva = await criar({ hospede_id: guest.id })

        const titular = await titular_of(reserva.id)
        expect(titular).toMatchObject({
          nome_completo: 'Carlos Silva Cadastro',
          numero_documento: '52998224725',
          profissao: 'Advogado',
          cidade: 'São Paulo',
        })
      })

      it('never overwrites the existing guest with the titular data', async () => {
        const guest = await seed_complete_guest()

        await criar({ hospede_id: guest.id })

        expect(await guests_repo.find_by_id(hotel_id, guest.id)).toMatchObject({
          nome_completo: 'Carlos Silva Cadastro',
          telefone: '11777776666',
          email: 'cadastro@exemplo.com',
          updated_at: guest.updated_at,
        })
        expect(await guests_of(hotel_id)).toHaveLength(1)
      })

      it('throws GuestNotFoundError for a guest of another hotel and stores nothing (CA18)', async () => {
        const other = await seed_complete_guest(OUTRO_HOTEL)

        await expect(criar({ hospede_id: other.id })).rejects.toThrow(
          GuestNotFoundError
        )
        expect(reservas_repo.items).toHaveLength(0)
        expect(hospedes_repo.items).toHaveLength(0)
        expect(await guests_of(hotel_id)).toHaveLength(0)
      })

      it('throws GuestNotFoundError for an unknown guest and stores nothing (RF13)', async () => {
        await expect(
          criar({ hospede_id: '00000000-0000-4000-8000-000000000000' })
        ).rejects.toThrow('Hóspede não encontrado.')
        expect(reservas_repo.items).toHaveLength(0)
        expect(hospedes_repo.items).toHaveLength(0)
      })
    })

    describe('(b)/(c) sem hospede_id: casa pelo contato do titular (CA16, CA18)', () => {
      it('links the single guest with the same normalized phone, without changing it', async () => {
        const guest = await seed_incomplete_guest({ telefone: '11999998888' })

        const reserva = await criar()

        const titular = await titular_of(reserva.id)
        expect(titular?.hospede_id).toBe(guest.id)
        expect(titular?.preenchido_por).toBe('sistema')
        expect(titular?.ficha_status).toBe('pendente')
        expect(await guests_repo.find_by_id(hotel_id, guest.id)).toMatchObject({
          nome_completo: 'Cadastro Incompleto',
          email: null,
        })
        expect(await guests_of(hotel_id)).toHaveLength(1)
      })

      it('links a complete guest found by phone as preenchida', async () => {
        const guest = await seed_complete_guest(hotel_id, {
          telefone: '11999998888',
        })

        const reserva = await criar()

        const titular = await titular_of(reserva.id)
        expect(titular?.hospede_id).toBe(guest.id)
        expect(titular?.ficha_status).toBe('preenchida')
      })

      it('falls back to the single guest with the same e-mail, ignoring case', async () => {
        const guest = await seed_incomplete_guest({
          email: 'CARLOS@exemplo.com',
        })

        const reserva = await criar()

        expect((await titular_of(reserva.id))?.hospede_id).toBe(guest.id)
      })

      it('skips an ambiguous phone and uses the single e-mail match', async () => {
        await seed_incomplete_guest({ telefone: '11999998888' }, hotel_id, 'Um')
        await seed_incomplete_guest(
          { telefone: '11999998888' },
          hotel_id,
          'Dois'
        )
        const by_email = await seed_incomplete_guest(
          { email: 'carlos@exemplo.com' },
          hotel_id,
          'Pelo Email'
        )

        const reserva = await criar()

        expect((await titular_of(reserva.id))?.hospede_id).toBe(by_email.id)
      })

      it('prefers the phone match over the e-mail match', async () => {
        const by_phone = await seed_incomplete_guest(
          { telefone: '11999998888' },
          hotel_id,
          'Pelo Telefone'
        )
        await seed_incomplete_guest(
          { email: 'carlos@exemplo.com' },
          hotel_id,
          'Pelo Email'
        )

        const reserva = await criar()

        expect((await titular_of(reserva.id))?.hospede_id).toBe(by_phone.id)
      })
    })

    describe('(d) nenhum cadastro casa: cria o hóspede (CA16)', () => {
      it('creates a guest with the normalized titular name, phone and e-mail', async () => {
        const reserva = await criar()

        const [created] = await guests_of(hotel_id)
        expect(created).toMatchObject({
          nome_completo: 'Carlos Silva',
          telefone: '11999998888',
          email: 'carlos@exemplo.com',
        })
        expect((await titular_of(reserva.id))?.hospede_id).toBe(created.id)
      })

      it('stores the new titular as pendente with preenchido_por and preenchido_em null', async () => {
        const reserva = await criar()

        const titular = await titular_of(reserva.id)
        expect(titular?.ficha_status).toBe('pendente')
        expect(titular?.preenchido_por).toBeNull()
        expect(titular?.preenchido_em).toBeNull()
      })

      it('creates a new guest when phone and e-mail are both ambiguous', async () => {
        for (const nome of ['Um', 'Dois']) {
          await seed_incomplete_guest(
            { telefone: '11999998888', email: 'carlos@exemplo.com' },
            hotel_id,
            nome
          )
        }

        const reserva = await criar()

        const guests = await guests_of(hotel_id)
        expect(guests).toHaveLength(3)
        const created = guests.find(g => g.nome_completo === 'Carlos Silva')
        expect((await titular_of(reserva.id))?.hospede_id).toBe(created?.id)
      })

      it('creates the guest from the titular name alone when there is no contact', async () => {
        const reserva = await criar({
          titular_telefone: undefined,
          titular_email: undefined,
        })

        const [created] = await guests_of(hotel_id)
        expect(created).toMatchObject({
          nome_completo: 'Carlos Silva',
          telefone: null,
          email: null,
        })
        expect((await titular_of(reserva.id))?.hospede_id).toBe(created.id)
      })

      it('never links a guest of another hotel with the same contact: creates one in the JWT hotel (CA17)', async () => {
        const other = await seed_incomplete_guest(
          { telefone: '11999998888', email: 'carlos@exemplo.com' },
          OUTRO_HOTEL,
          'Outro Hotel'
        )

        const reserva = await criar()

        const titular = await titular_of(reserva.id)
        expect(titular?.hospede_id).not.toBe(other.id)
        const [created] = await guests_of(hotel_id)
        expect(titular?.hospede_id).toBe(created.id)
        expect(await guests_of(OUTRO_HOTEL)).toHaveLength(1)
      })
    })

    describe('validação e escopo da gravação', () => {
      it.each([
        ['an invalid phone', { titular_telefone: '12345' }],
        ['a name too short for the guest record', { titular_nome: 'Al' }],
      ])('rejects %s with GuestValidationError and stores nothing (RF18)', async (_case, extra) => {
        await expect(criar(extra)).rejects.toThrow(GuestValidationError)
        expect(reservas_repo.items).toHaveLength(0)
        expect(hospedes_repo.items).toHaveLength(0)
        expect(await guests_of(hotel_id)).toHaveLength(0)
      })

      it('stores only position 1 in the pivot; positions 2..N stay virtual (RF20)', async () => {
        const reserva = await criar()

        const rows = hospedes_repo.items.filter(
          r => r.reserva_id === reserva.id
        )
        expect(rows.map(r => r.posicao)).toEqual([1])
        expect(reserva.guest_positions.map(p => p.id === null)).toEqual([
          false,
          true,
          true,
        ])
      })

      it('scopes the pivot row to the JWT hotel (RF26)', async () => {
        const reserva = await criar()

        expect(hospedes_repo.items[0]).toMatchObject({
          hotel_id,
          reserva_id: reserva.id,
          posicao: 1,
        })
      })

      it('creates no guest nor pivot row when the reservation is rejected (RNF06)', async () => {
        const quarto_outro_hotel = await quartos_repo.create({
          hotel_id: OUTRO_HOTEL,
          categoria_id,
          identificacao: '201',
          limite_hospedes: 3,
          camas: [{ tipo: 'casal', quantidade: 1 }],
        })

        await expect(
          criar({ quarto_id: quarto_outro_hotel.id })
        ).rejects.toThrow(ReservaValidationError)
        expect(hospedes_repo.items).toHaveLength(0)
      })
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
    const guests_repo = new InMemoryGuestRepository()
    const hospedes_repo = new InMemoryReservaHospedeRepository(
      undefined,
      guests_repo
    )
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
      },
      guests_repo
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
