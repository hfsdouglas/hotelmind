import { beforeEach, describe, expect, it } from 'vitest'
import {
  ReservaNotFoundError,
  ReservaTransicaoInvalidaError,
} from '@/core/errors/reserva_errors'
import {
  InMemoryReservaHospedeRepository,
  InMemoryReservaRepository,
} from '@/core/repositories/reservas/in-memory/in_memory_reserva_repository'
import { ReservaStatusService } from '@/core/services/reserva_status_service'
import { AlterarStatusReservaUseCase } from './alterar_status_reserva_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'
const USER_ID = 'user-1'

describe('AlterarStatusReservaUseCase', () => {
  let repo: InMemoryReservaRepository
  let use_case: AlterarStatusReservaUseCase

  async function criar_reserva(
    hotel_id: string,
    status:
      | 'a_confirmar'
      | 'confirmada'
      | 'check_in'
      | 'check_out'
      | 'cancelada'
  ) {
    return repo.create({
      hotel_id,
      codigo: 'RES-0101',
      titular_nome: 'Ana Souza',
      quarto_id: 'quarto-101',
      regime_alimentacao_id: 'regime-1',
      check_in: '2026-12-02',
      check_out: '2026-12-04',
      quantidade_adultos: 2,
      valor_total: '1500.00',
      detalhamento_diarias: [],
      token_fnrh: 'token-1234567890abcdef12345678',
      status,
    })
  }

  beforeEach(() => {
    repo = new InMemoryReservaRepository(new InMemoryReservaHospedeRepository())
    use_case = new AlterarStatusReservaUseCase(repo)
  })

  it('realiza check-in de reserva confirmada e registra o histórico', async () => {
    const reserva = await criar_reserva(HOTEL_A, 'confirmada')

    const result = await use_case.execute({
      reserva_id: reserva.id,
      hotel_id: HOTEL_A,
      status_novo: 'check_in',
      user_id: USER_ID,
    })

    expect(result.status).toBe('check_in')
    expect(repo.historico).toHaveLength(1)
    expect(repo.historico[0]).toMatchObject({
      reserva_id: reserva.id,
      status_anterior: 'confirmada',
      status_novo: 'check_in',
      user_id: USER_ID,
    })
  })

  it('permite check-in de reserva a_confirmar registrando o histórico', async () => {
    const reserva = await criar_reserva(HOTEL_A, 'a_confirmar')

    const result = await use_case.execute({
      reserva_id: reserva.id,
      hotel_id: HOTEL_A,
      status_novo: 'check_in',
      user_id: USER_ID,
    })

    expect(result.status).toBe('check_in')
    expect(repo.historico).toHaveLength(1)
  })

  it('rejeita check-in de reserva cancelada sem alterar status nem histórico', async () => {
    const reserva = await criar_reserva(HOTEL_A, 'cancelada')

    await expect(
      use_case.execute({
        reserva_id: reserva.id,
        hotel_id: HOTEL_A,
        status_novo: 'check_in',
        user_id: USER_ID,
      })
    ).rejects.toBeInstanceOf(ReservaTransicaoInvalidaError)

    expect((await repo.find_by_id(reserva.id, HOTEL_A))?.status).toBe(
      'cancelada'
    )
    expect(repo.historico).toHaveLength(0)
  })

  it('não altera reserva de outro hotel (isolamento entre hotéis)', async () => {
    const reserva = await criar_reserva(HOTEL_A, 'confirmada')

    await expect(
      use_case.execute({
        reserva_id: reserva.id,
        hotel_id: HOTEL_B,
        status_novo: 'check_in',
        user_id: USER_ID,
      })
    ).rejects.toBeInstanceOf(ReservaNotFoundError)

    expect((await repo.find_by_id(reserva.id, HOTEL_A))?.status).toBe(
      'confirmada'
    )
    expect(repo.historico).toHaveLength(0)
  })

  it('trata check_in para check_in como no-op sem erro', async () => {
    const reserva = await criar_reserva(HOTEL_A, 'check_in')

    const result = await use_case.execute({
      reserva_id: reserva.id,
      hotel_id: HOTEL_A,
      status_novo: 'check_in',
      user_id: USER_ID,
    })

    expect(result.status).toBe('check_in')
  })

  describe('instantes de check-in e check-out realizados (CA01 a CA03)', () => {
    const CHECK_IN_AT = new Date('2026-11-28T14:05:00.000Z')
    const CHECK_OUT_AT = new Date('2026-11-30T11:40:00.000Z')
    let now: Date
    let clocked: AlterarStatusReservaUseCase

    function change_status(
      reserva_id: string,
      status_novo:
        | 'confirmada'
        | 'check_in'
        | 'check_out'
        | 'cancelada'
        | 'no_show',
      hotel_id = HOTEL_A
    ) {
      return clocked.execute({
        reserva_id,
        hotel_id,
        status_novo,
        user_id: USER_ID,
      })
    }

    beforeEach(() => {
      now = CHECK_IN_AT
      clocked = new AlterarStatusReservaUseCase(
        repo,
        new ReservaStatusService(),
        () => now
      )
    })

    it('grava check_in_realizado_em com o instante do relógio ao fazer check-in de reserva confirmada', async () => {
      const reserva = await criar_reserva(HOTEL_A, 'confirmada')

      const result = await change_status(reserva.id, 'check_in')

      expect(result.check_in_realizado_em).toEqual(CHECK_IN_AT)
      expect(result.check_out_realizado_em).toBeNull()
      const stored = await repo.find_by_id(reserva.id, HOTEL_A)
      expect(stored?.check_in_realizado_em).toEqual(CHECK_IN_AT)
      expect(stored?.check_out_realizado_em).toBeNull()
    })

    it('grava check_in_realizado_em ao fazer check-in de reserva a_confirmar', async () => {
      const reserva = await criar_reserva(HOTEL_A, 'a_confirmar')

      const result = await change_status(reserva.id, 'check_in')

      expect(result.check_in_realizado_em).toEqual(CHECK_IN_AT)
    })

    it('grava check_out_realizado_em no check-out e mantém o check_in_realizado_em original', async () => {
      const reserva = await criar_reserva(HOTEL_A, 'confirmada')
      await change_status(reserva.id, 'check_in')
      now = CHECK_OUT_AT

      const result = await change_status(reserva.id, 'check_out')

      expect(result.check_in_realizado_em).toEqual(CHECK_IN_AT)
      expect(result.check_out_realizado_em).toEqual(CHECK_OUT_AT)
      const stored = await repo.find_by_id(reserva.id, HOTEL_A)
      expect(stored?.check_in_realizado_em).toEqual(CHECK_IN_AT)
      expect(stored?.check_out_realizado_em).toEqual(CHECK_OUT_AT)
    })

    it('não regrava check_in_realizado_em quando o status já é check_in', async () => {
      const reserva = await criar_reserva(HOTEL_A, 'confirmada')
      await change_status(reserva.id, 'check_in')
      now = new Date('2026-11-28T20:00:00.000Z')

      const result = await change_status(reserva.id, 'check_in')

      expect(result.check_in_realizado_em).toEqual(CHECK_IN_AT)
    })

    it.each([
      ['a_confirmar', 'confirmada'],
      ['confirmada', 'cancelada'],
      ['confirmada', 'no_show'],
    ] as const)('não preenche os instantes na troca de %s para %s', async (atual, novo) => {
      const reserva = await criar_reserva(HOTEL_A, atual)

      const result = await change_status(reserva.id, novo)

      expect(result.status).toBe(novo)
      expect(result.check_in_realizado_em).toBeNull()
      expect(result.check_out_realizado_em).toBeNull()
    })

    it('rejeita a transição inválida de check_out para check_in sem gravar nada', async () => {
      const reserva = await criar_reserva(HOTEL_A, 'check_out')

      await expect(
        change_status(reserva.id, 'check_in')
      ).rejects.toBeInstanceOf(ReservaTransicaoInvalidaError)

      const stored = await repo.find_by_id(reserva.id, HOTEL_A)
      expect(stored?.status).toBe('check_out')
      expect(stored?.check_in_realizado_em).toBeNull()
      expect(stored?.check_out_realizado_em).toBeNull()
    })

    it('não grava check_in_realizado_em quando outro hotel tenta o check-in (isolamento)', async () => {
      const reserva = await criar_reserva(HOTEL_A, 'confirmada')

      await expect(
        change_status(reserva.id, 'check_in', HOTEL_B)
      ).rejects.toBeInstanceOf(ReservaNotFoundError)

      const stored = await repo.find_by_id(reserva.id, HOTEL_A)
      expect(stored?.status).toBe('confirmada')
      expect(stored?.check_in_realizado_em).toBeNull()
    })
  })
})
