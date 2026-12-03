import { beforeEach, describe, expect, it } from 'vitest'
import { InMemoryQuartoRepository } from '@/core/repositories/quartos/in-memory/in_memory_quarto_repository'
import {
  InMemoryReservaHospedeRepository,
  InMemoryReservaRepository,
} from '@/core/repositories/reservas/in-memory/in_memory_reserva_repository'
import { InMemoryTarifarioRepository } from '@/core/repositories/tarifarios/in-memory/in_memory_tarifario_repository'
import { ConsultarDisponibilidadeUseCase } from './consultar_disponibilidade_use_case'

const HOTEL = 'hotel-disp-123'
const OTHER_HOTEL = 'hotel-disp-outro'
const REGIME = 'regime-cafe'
const CATEGORIA = 'cat-suite'

describe('ConsultarDisponibilidadeUseCase - ignorar_reserva_id e ordenação', () => {
  let reservas_repo: InMemoryReservaRepository
  let quartos_repo: InMemoryQuartoRepository
  let tarifarios_repo: InMemoryTarifarioRepository
  let use_case: ConsultarDisponibilidadeUseCase

  async function seed_quarto(hotel_id: string, identificacao: string) {
    return quartos_repo.create({
      hotel_id,
      categoria_id: CATEGORIA,
      identificacao,
      limite_hospedes: 2,
      camas: [{ tipo: 'casal', quantidade: 1 }],
    })
  }

  async function seed_tarifa(hotel_id: string) {
    await tarifarios_repo.create({
      hotel_id,
      categoria_quarto_ids: [CATEGORIA],
      regime_alimentacao_id: REGIME,
      nome: 'Tarifa Suíte',
      valor_diaria: '200.00',
      datas: ['2026-12-10', '2026-12-11'],
      ativo: true,
    })
  }

  async function seed_reserva(hotel_id: string, quarto_id: string) {
    return reservas_repo.create({
      hotel_id,
      codigo: `R-${quarto_id.slice(0, 6)}`,
      titular_nome: 'Titular Atual',
      quarto_id,
      regime_alimentacao_id: REGIME,
      check_in: '2026-12-10',
      check_out: '2026-12-12',
      quantidade_adultos: 2,
      valor_total: '400.00',
      detalhamento_diarias: [],
      token_fnrh: `token-${quarto_id}-1234567890abcdef`,
    })
  }

  const input = {
    hotel_id: HOTEL,
    check_in: '2026-12-10',
    check_out: '2026-12-12',
    regime_alimentacao_id: REGIME,
    pessoas: 2,
  }

  beforeEach(() => {
    reservas_repo = new InMemoryReservaRepository(
      new InMemoryReservaHospedeRepository()
    )
    quartos_repo = new InMemoryQuartoRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()
    use_case = new ConsultarDisponibilidadeUseCase(
      reservas_repo,
      quartos_repo,
      tarifarios_repo
    )
  })

  it('inclui o quarto da reserva ignorada e mantém a ordem natural 101, 102, 103', async () => {
    await seed_quarto(HOTEL, '103')
    const q102 = await seed_quarto(HOTEL, '102')
    await seed_quarto(HOTEL, '101')
    await seed_tarifa(HOTEL)
    const reserva = await seed_reserva(HOTEL, q102.id)

    const result = await use_case.execute({
      ...input,
      ignorar_reserva_id: reserva.id,
    })

    expect(result.map(q => q.identificacao)).toEqual(['101', '102', '103'])
  })

  it('exclui o quarto ocupado quando nenhuma reserva é ignorada', async () => {
    await seed_quarto(HOTEL, '101')
    const q102 = await seed_quarto(HOTEL, '102')
    await seed_quarto(HOTEL, '103')
    await seed_tarifa(HOTEL)
    await seed_reserva(HOTEL, q102.id)

    const result = await use_case.execute(input)

    expect(result.map(q => q.identificacao)).toEqual(['101', '103'])
  })

  it('não expõe quartos de outro hotel mesmo ignorando uma reserva daquele hotel', async () => {
    await seed_quarto(HOTEL, '101')
    await seed_tarifa(HOTEL)
    const outro_quarto = await seed_quarto(OTHER_HOTEL, '102')
    await seed_tarifa(OTHER_HOTEL)
    const reserva_outro_hotel = await seed_reserva(OTHER_HOTEL, outro_quarto.id)

    const result = await use_case.execute({
      ...input,
      ignorar_reserva_id: reserva_outro_hotel.id,
    })

    expect(result.map(q => q.identificacao)).toEqual(['101'])
  })
})
