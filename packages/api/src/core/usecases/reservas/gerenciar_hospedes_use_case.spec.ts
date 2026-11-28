import type { SaveFichaPayload } from '@hotelmind/contracts'
import { beforeEach, describe, expect, it } from 'vitest'
import { GuestDocumentConflictError } from '@/core/errors/guest_errors'
import {
  ReservaHospedeDuplicadoError,
  ReservaNotFoundError,
  ReservaTransicaoInvalidaError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { InMemoryQuartoRepository } from '@/core/repositories/quartos/in-memory/in_memory_quarto_repository'
import { InMemoryRegimeAlimentacaoRepository } from '@/core/repositories/regimes_alimentacao/in-memory/in_memory_regime_alimentacao_repository'
import {
  InMemoryReservaHospedeRepository,
  InMemoryReservaRepository,
} from '@/core/repositories/reservas/in-memory/in_memory_reserva_repository'
import { InMemoryTarifarioRepository } from '@/core/repositories/tarifarios/in-memory/in_memory_tarifario_repository'
import { FichaGuestService } from '@/core/services/ficha_guest_service'
import { AlterarStatusReservaUseCase } from './alterar_status_reserva_use_case'
import { BuscarReservaUseCase } from './buscar_reserva_use_case'
import { ConsultarDisponibilidadeUseCase } from './consultar_disponibilidade_use_case'
import { EditarReservaUseCase } from './editar_reserva_use_case'
import { SalvarFichaHospedeUseCase } from './salvar_ficha_hospede_use_case'

const HOTEL = 'hotel-gestao-123'
const OUTRO_HOTEL = 'hotel-outro-456'

/** Complete FNRH ficha (Rev. 2: every save validates the whole ficha). */
const FICHA_COMPLETA: SaveFichaPayload = {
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

describe('Gerenciar Hospedes, Status e Edição da Reserva', () => {
  let reservas_repo: InMemoryReservaRepository
  let hospedes_repo: InMemoryReservaHospedeRepository
  let guests_repo: InMemoryGuestRepository
  let guest_addresses: InMemoryGuestAddressRepository
  let quartos_repo: InMemoryQuartoRepository
  let regimes_repo: InMemoryRegimeAlimentacaoRepository
  let tarifarios_repo: InMemoryTarifarioRepository
  let salvar_ficha_use_case: SalvarFichaHospedeUseCase
  let alterar_status_use_case: AlterarStatusReservaUseCase
  let editar_reserva_use_case: EditarReservaUseCase
  let buscar_reserva_use_case: BuscarReservaUseCase

  let reserva_id: string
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

    const disp = new ConsultarDisponibilidadeUseCase(
      reservas_repo,
      quartos_repo,
      tarifarios_repo
    )

    salvar_ficha_use_case = new SalvarFichaHospedeUseCase(
      reservas_repo,
      hospedes_repo,
      new FichaGuestService(guests_repo, guest_addresses)
    )
    alterar_status_use_case = new AlterarStatusReservaUseCase(reservas_repo)
    editar_reserva_use_case = new EditarReservaUseCase(
      reservas_repo,
      hospedes_repo,
      quartos_repo,
      regimes_repo,
      tarifarios_repo,
      undefined,
      undefined,
      undefined,
      disp
    )
    buscar_reserva_use_case = new BuscarReservaUseCase(reservas_repo)

    const q = await quartos_repo.create({
      hotel_id: HOTEL,
      categoria_id: 'cat-1',
      identificacao: '101',
      limite_hospedes: 4,
      camas: [{ tipo: 'casal', quantidade: 1 }],
    })
    quarto_id = q.id

    const r = await regimes_repo.create({
      hotel_id: HOTEL,
      titulo: 'Café',
      cor_pulseira: '#fff',
      ativo: true,
    })
    regime_id = r.id

    await tarifarios_repo.create({
      hotel_id: HOTEL,
      categoria_quarto_ids: ['cat-1'],
      regime_alimentacao_id: regime_id,
      nome: 'Tarifa',
      valor_diaria: '200.00',
      datas: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'],
      ativo: true,
    })

    const criada = await reservas_repo.create({
      hotel_id: HOTEL,
      codigo: 'RES-000001',
      titular_nome: 'Marcos',
      quarto_id,
      regime_alimentacao_id: regime_id,
      check_in: '2026-12-01',
      check_out: '2026-12-03',
      quantidade_adultos: 2,
      valor_total: '400.00',
      detalhamento_diarias: [],
      token_fnrh: 'token-abc',
      status: 'a_confirmar',
    })
    reserva_id = criada.id
  })

  /** Creates a guest and links it to a position (pivot row). */
  async function link_guest(
    posicao: number,
    nome_completo: string,
    extra: Partial<{
      tipo_documento: 'cpf' | 'rg' | 'passaporte' | 'outro'
      numero_documento: string
      ficha_status: 'pendente' | 'preenchida'
    }> = {}
  ) {
    const guest = await guests_repo.create(HOTEL, {
      nome_completo,
      tipo_documento: extra.tipo_documento ?? null,
      numero_documento: extra.numero_documento ?? null,
    })
    await hospedes_repo.create({
      hotel_id: HOTEL,
      reserva_id,
      hospede_id: guest.id,
      posicao,
      ficha_status: extra.ficha_status ?? 'pendente',
      preenchido_por: null,
      preenchido_em: null,
    })
    return guest
  }

  function salvar(posicao: number, dados: SaveFichaPayload) {
    return salvar_ficha_use_case.execute({
      reserva_id,
      hotel_id: HOTEL,
      posicao,
      dados,
    })
  }

  async function guests_of(hotel_id: string) {
    const { data } = await guests_repo.list(hotel_id, {
      pagina: 1,
      limite: 50,
    })
    return data
  }

  describe('SalvarFichaHospedeUseCase - posição vazia (RF21, CA19)', () => {
    it('creates a guest with the personal data and links it as preenchida by hotel', async () => {
      const ficha = await salvar(1, FICHA_COMPLETA)

      const [guest] = await guests_of(HOTEL)
      expect(guest).toMatchObject({
        nome_completo: 'Marcos Braz',
        tipo_documento: 'rg',
        numero_documento: '12345678',
        profissao: 'Engenheiro',
        telefone: '11999998888',
      })
      expect(ficha).toMatchObject({
        hospede_id: guest.id,
        posicao: 1,
        ficha_status: 'preenchida',
        preenchido_por: 'hotel',
        nome_completo: 'Marcos Braz',
      })
      expect(ficha.id).toEqual(expect.any(String))
      expect(ficha.preenchido_em).toBeInstanceOf(Date)
    })

    it('writes the address to hospedes_enderecos', async () => {
      const ficha = await salvar(1, FICHA_COMPLETA)

      expect(
        await guest_addresses.find_by_guest_id(HOTEL, ficha.hospede_id ?? '')
      ).toMatchObject({ logradouro: 'Av Paulista', cidade: 'São Paulo' })
    })

    it('stores only stay data and status in the pivot row', async () => {
      await salvar(1, FICHA_COMPLETA)

      const [row] = hospedes_repo.items
      expect(row).toMatchObject({
        hotel_id: HOTEL,
        reserva_id,
        posicao: 1,
        motivo_viagem: 'Lazer',
        meio_transporte: 'Avião',
        ficha_status: 'preenchida',
        preenchido_por: 'hotel',
      })
      expect(row).not.toHaveProperty('nome_completo')
      expect(row).not.toHaveProperty('numero_documento')
    })

    it('links the existing guest of the hotel with the same document and updates it', async () => {
      const existente = await guests_repo.create(HOTEL, {
        nome_completo: 'Marcos Antigo',
        tipo_documento: 'rg',
        numero_documento: '12345678',
        profissao: 'Estudante',
      })

      const ficha = await salvar(2, FICHA_COMPLETA)

      expect(ficha.hospede_id).toBe(existente.id)
      expect(await guests_of(HOTEL)).toHaveLength(1)
      expect(await guests_repo.find_by_id(HOTEL, existente.id)).toMatchObject({
        nome_completo: 'Marcos Braz',
        profissao: 'Engenheiro',
      })
    })

    it('never links a guest of another hotel with the same document (RF26)', async () => {
      const de_outro = await guests_repo.create(OUTRO_HOTEL, {
        nome_completo: 'Outro Hotel',
        tipo_documento: 'rg',
        numero_documento: '12345678',
      })

      const ficha = await salvar(1, FICHA_COMPLETA)

      expect(ficha.hospede_id).not.toBe(de_outro.id)
      expect(await guests_of(HOTEL)).toHaveLength(1)
      expect(
        await guests_repo.find_by_id(OUTRO_HOTEL, de_outro.id)
      ).toMatchObject({ nome_completo: 'Outro Hotel' })
    })

    it('rejects a ficha without nome_completo and writes nothing (CA19)', async () => {
      const { nome_completo: _omit, ...sem_nome } = FICHA_COMPLETA

      await expect(salvar(1, sem_nome)).rejects.toThrow(ReservaValidationError)
      expect(hospedes_repo.items).toHaveLength(0)
      expect(await guests_of(HOTEL)).toHaveLength(0)
    })
  })

  describe('SalvarFichaHospedeUseCase - posição vinculada (RF21, CA20, RF25)', () => {
    it('updates the linked guest record, not the pivot, with the personal data', async () => {
      const guest = await link_guest(1, 'Marcos Antigo')

      const ficha = await salvar(1, FICHA_COMPLETA)

      expect(ficha.hospede_id).toBe(guest.id)
      expect(await guests_of(HOTEL)).toHaveLength(1)
      expect(await guests_repo.find_by_id(HOTEL, guest.id)).toMatchObject({
        nome_completo: 'Marcos Braz',
        numero_documento: '12345678',
      })
      expect(hospedes_repo.items).toHaveLength(1)
      expect(hospedes_repo.items[0]).toMatchObject({
        hospede_id: guest.id,
        ficha_status: 'preenchida',
        preenchido_por: 'hotel',
        motivo_viagem: 'Lazer',
      })
    })

    it('keeps the pivot row id when updating a linked position', async () => {
      await link_guest(1, 'Marcos Antigo')
      const before = hospedes_repo.items[0].id

      const ficha = await salvar(1, FICHA_COMPLETA)

      expect(ficha.id).toBe(before)
    })

    it('shows the change in every reservation linked to the same guest, without recalculating their status (RF25)', async () => {
      const guest = await link_guest(1, 'Marcos Antigo')
      const outra = await reservas_repo.create({
        hotel_id: HOTEL,
        codigo: 'RES-000002',
        titular_nome: 'Marcos',
        quarto_id,
        regime_alimentacao_id: regime_id,
        check_in: '2026-12-10',
        check_out: '2026-12-12',
        quantidade_adultos: 1,
        valor_total: '400.00',
        detalhamento_diarias: [],
        token_fnrh: 'token-outra',
        status: 'a_confirmar',
      })
      await hospedes_repo.create({
        hotel_id: HOTEL,
        reserva_id: outra.id,
        hospede_id: guest.id,
        posicao: 1,
        ficha_status: 'pendente',
        preenchido_por: null,
        preenchido_em: null,
      })

      await salvar(1, FICHA_COMPLETA)

      const [na_outra] = await hospedes_repo.find_by_reserva_id(HOTEL, outra.id)
      expect(na_outra.nome_completo).toBe('Marcos Braz')
      expect(na_outra.ficha_status).toBe('pendente')
    })
  })

  describe('SalvarFichaHospedeUseCase - validação obrigatória (Rev. 2, RF28, CA27)', () => {
    it('rejects an incomplete ficha on an empty position and writes nothing', async () => {
      await expect(salvar(1, { nome_completo: 'Marcos Braz' })).rejects.toThrow(
        ReservaValidationError
      )
      expect(hospedes_repo.items).toHaveLength(0)
      expect(await guests_of(HOTEL)).toHaveLength(0)
      expect(guest_addresses.items).toHaveLength(0)
    })

    it('rejects an incomplete ficha on a linked position and changes neither the guest nor the pivot', async () => {
      const guest = await link_guest(1, 'Marcos Antigo')

      await expect(salvar(1, { nome_completo: 'Outro Nome' })).rejects.toThrow(
        ReservaValidationError
      )
      expect(await guests_repo.find_by_id(HOTEL, guest.id)).toMatchObject({
        nome_completo: 'Marcos Antigo',
      })
      expect(hospedes_repo.items[0].ficha_status).toBe('pendente')
    })

    it.each([
      ['concluir true', true],
      ['concluir false', false],
    ])('ignores %s: a complete ficha is always preenchida', async (_case, concluir) => {
      const ficha = await salvar(1, {
        ...FICHA_COMPLETA,
        concluir,
      } as SaveFichaPayload)

      expect(ficha.ficha_status).toBe('preenchida')
    })
  })

  describe('SalvarFichaHospedeUseCase - conflitos (RF22, CA21)', () => {
    it('rejects with ReservaHospedeDuplicadoError a guest already in another position and writes nothing', async () => {
      const titular = await link_guest(1, 'Marcos Braz', {
        tipo_documento: 'rg',
        numero_documento: '12345678',
      })

      await expect(salvar(2, FICHA_COMPLETA)).rejects.toThrow(
        ReservaHospedeDuplicadoError
      )
      await expect(salvar(2, FICHA_COMPLETA)).rejects.toThrow(
        'Este hóspede já está em outra posição da reserva.'
      )
      expect(hospedes_repo.items).toHaveLength(1)
      expect(hospedes_repo.items[0].hospede_id).toBe(titular.id)
    })

    it('rejects with GuestDocumentConflictError a document of another guest of the hotel and writes nothing', async () => {
      const vinculado = await link_guest(1, 'Marcos Antigo', {
        tipo_documento: 'rg',
        numero_documento: '99999999',
      })
      await guests_repo.create(HOTEL, {
        nome_completo: 'Dono do Documento',
        tipo_documento: 'rg',
        numero_documento: '12345678',
      })

      await expect(salvar(1, FICHA_COMPLETA)).rejects.toThrow(
        GuestDocumentConflictError
      )
      expect(await guests_repo.find_by_id(HOTEL, vinculado.id)).toMatchObject({
        nome_completo: 'Marcos Antigo',
        numero_documento: '99999999',
      })
      expect(hospedes_repo.items[0].ficha_status).toBe('pendente')
    })
  })

  describe('SalvarFichaHospedeUseCase - escopo', () => {
    it.each([0, 3])('rejects the invalid position %i', async posicao => {
      await expect(salvar(posicao, FICHA_COMPLETA)).rejects.toThrow(
        ReservaValidationError
      )
    })

    it('rejects a reservation of another hotel with ReservaNotFoundError and writes nothing', async () => {
      await expect(
        salvar_ficha_use_case.execute({
          reserva_id,
          hotel_id: OUTRO_HOTEL,
          posicao: 1,
          dados: FICHA_COMPLETA,
        })
      ).rejects.toThrow(ReservaNotFoundError)
      expect(hospedes_repo.items).toHaveLength(0)
      expect(await guests_of(OUTRO_HOTEL)).toHaveLength(0)
    })
  })

  describe('BuscarReservaUseCase - posições (RF17, CA22)', () => {
    it('returns total_hospedes positions with id null for the empty ones', async () => {
      await link_guest(1, 'Marcos Braz')

      const reserva = await buscar_reserva_use_case.execute({
        id: reserva_id,
        hotel_id: HOTEL,
      })

      expect(
        reserva.guest_positions.map(p => [p.posicao, p.id === null])
      ).toEqual([
        [1, false],
        [2, true],
      ])
      expect(reserva.guest_positions[0].nome_completo).toBe('Marcos Braz')
    })
  })

  it('permite transições de status válidas e rejeita inválidas', async () => {
    // a_confirmar -> confirmada (válida)
    const c1 = await alterar_status_use_case.execute({
      reserva_id,
      hotel_id: HOTEL,
      status_novo: 'confirmada',
    })
    expect(c1.status).toBe('confirmada')

    // confirmada -> check_out (inválida, precisa passar por check_in)
    await expect(
      alterar_status_use_case.execute({
        reserva_id,
        hotel_id: HOTEL,
        status_novo: 'check_out',
      })
    ).rejects.toThrow(ReservaTransicaoInvalidaError)

    // confirmada -> check_in (válida)
    const c2 = await alterar_status_use_case.execute({
      reserva_id,
      hotel_id: HOTEL,
      status_novo: 'check_in',
    })
    expect(c2.status).toBe('check_in')

    // check_in -> check_out (válida)
    const c3 = await alterar_status_use_case.execute({
      reserva_id,
      hotel_id: HOTEL,
      status_novo: 'check_out',
    })
    expect(c3.status).toBe('check_out')

    // check_out é final -> não pode mudar para cancelada
    await expect(
      alterar_status_use_case.execute({
        reserva_id,
        hotel_id: HOTEL,
        status_novo: 'cancelada',
      })
    ).rejects.toThrow(ReservaTransicaoInvalidaError)
  })

  describe('EditarReservaUseCase - quantidade de pessoas (RF23, CA23)', () => {
    function editar_pessoas(quantidade_adultos: number) {
      return editar_reserva_use_case.execute({
        reserva_id,
        hotel_id: HOTEL,
        dados: { quantidade_adultos, quantidade_criancas: 0 },
      })
    }

    it('blocks reducing when a preenchida row is above the new total and changes nothing', async () => {
      await link_guest(2, 'Hóspede Dois', { ficha_status: 'preenchida' })

      await expect(editar_pessoas(1)).rejects.toThrow(ReservaValidationError)
      expect(hospedes_repo.items.map(r => r.posicao)).toEqual([2])
      const atual = await reservas_repo.find_by_id(reserva_id, HOTEL)
      expect(atual?.quantidade_adultos).toBe(2)
    })

    it('removes the pending rows above the new total when reducing', async () => {
      await link_guest(1, 'Titular', { ficha_status: 'preenchida' })
      await link_guest(2, 'Hóspede Dois', { ficha_status: 'pendente' })

      await editar_pessoas(1)

      expect(hospedes_repo.items.map(r => r.posicao)).toEqual([1])
    })

    it('reduces without touching anything when the removed positions are virtual', async () => {
      await link_guest(1, 'Titular')

      await editar_pessoas(1)

      expect(hospedes_repo.items.map(r => r.posicao)).toEqual([1])
    })

    it('does not create rows when increasing; the new positions are virtual', async () => {
      await link_guest(1, 'Titular')

      const editada = await editar_pessoas(4)

      expect(hospedes_repo.items).toHaveLength(1)
      expect(editada.guest_positions.map(p => p.id === null)).toEqual([
        false,
        true,
        true,
        true,
      ])
    })

    it('never removes the rows of another reservation (RF26)', async () => {
      const outra = await reservas_repo.create({
        hotel_id: HOTEL,
        codigo: 'RES-000003',
        titular_nome: 'Outra',
        quarto_id,
        regime_alimentacao_id: regime_id,
        check_in: '2026-12-10',
        check_out: '2026-12-12',
        quantidade_adultos: 2,
        valor_total: '400.00',
        detalhamento_diarias: [],
        token_fnrh: 'token-3',
        status: 'a_confirmar',
      })
      const guest = await guests_repo.create(HOTEL, {
        nome_completo: 'Outra Dois',
      })
      await hospedes_repo.create({
        hotel_id: HOTEL,
        reserva_id: outra.id,
        hospede_id: guest.id,
        posicao: 2,
        ficha_status: 'pendente',
        preenchido_por: null,
        preenchido_em: null,
      })

      await editar_pessoas(1)

      expect(
        hospedes_repo.items.filter(r => r.reserva_id === outra.id)
      ).toHaveLength(1)
    })
  })
})
