import { beforeEach, describe, expect, it } from 'vitest'
import {
  InMemoryReservaHospedeRepository,
  InMemoryReservaRepository,
} from '@/core/repositories/reservas/in-memory/in_memory_reserva_repository'
import { BuscarReservaUseCase } from './buscar_reserva_use_case'
import { ListarReservasUseCase } from './listar_reservas_use_case'

describe('ListarReservasUseCase & BuscarReservaUseCase', () => {
  let reservas_repo: InMemoryReservaRepository
  let hospedes_repo: InMemoryReservaHospedeRepository
  let listar_use_case: ListarReservasUseCase
  let buscar_use_case: BuscarReservaUseCase

  const hotel_id = 'hotel-list-123'

  beforeEach(async () => {
    hospedes_repo = new InMemoryReservaHospedeRepository()
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    listar_use_case = new ListarReservasUseCase(reservas_repo)
    buscar_use_case = new BuscarReservaUseCase(reservas_repo)

    const r1 = await reservas_repo.create({
      hotel_id,
      codigo: 'RES-000001',
      titular_nome: 'Lucas Silva',
      quarto_id: 'q1',
      regime_alimentacao_id: 'r1',
      check_in: '2026-12-01',
      check_out: '2026-12-03',
      quantidade_adultos: 2,
      valor_total: '500.00',
      detalhamento_diarias: [],
      status: 'confirmada',
      token_fnrh: 'token-lucas',
    })

    await hospedes_repo.create_many([
      {
        reserva_id: r1.id,
        posicao: 1,
        ficha_status: 'preenchida',
        nome_completo: 'Lucas Silva',
      },
      { reserva_id: r1.id, posicao: 2, ficha_status: 'pendente' },
    ])

    await reservas_repo.create({
      hotel_id,
      codigo: 'RES-000002',
      titular_nome: 'Ana Paula',
      quarto_id: 'q2',
      regime_alimentacao_id: 'r2',
      check_in: '2026-12-05',
      check_out: '2026-12-08',
      quantidade_adultos: 1,
      valor_total: '600.00',
      detalhamento_diarias: [],
      status: 'a_confirmar',
      token_fnrh: 'token-ana',
    })
  })

  it('deve listar reservas do hotel com paginação', async () => {
    const res = await listar_use_case.execute({
      hotel_id,
      pagina: 1,
      limite: 10,
    })
    expect(res.data).toHaveLength(2)
    expect(res.meta.total).toBe(2)
  })

  it('deve filtrar por status', async () => {
    const res = await listar_use_case.execute({
      hotel_id,
      status: 'confirmada',
    })
    expect(res.data).toHaveLength(1)
    expect(res.data[0].codigo).toBe('RES-000001')
    expect(res.data[0].fichas_preenchidas).toBe(1)
    expect(res.data[0].total_hospedes).toBe(2)
  })

  it('deve buscar por id com lista de hóspedes inclusa', async () => {
    const list = await listar_use_case.execute({ hotel_id })
    const r1 = list.data.find(r => r.codigo === 'RES-000001')
    expect(r1).toBeDefined()
    if (!r1) return

    const found = await buscar_use_case.execute({ id: r1.id, hotel_id })
    expect(found.id).toBe(r1.id)
    expect(found.hospedes).toHaveLength(2)
  })

  describe('filtro por período de check-in', () => {
    const hotel_b = 'hotel-list-outro'

    async function criar_reserva(
      hotel: string,
      codigo: string,
      check_in: string
    ) {
      await reservas_repo.create({
        hotel_id: hotel,
        codigo,
        titular_nome: `Titular ${codigo}`,
        quarto_id: 'q1',
        regime_alimentacao_id: 'r1',
        check_in,
        check_out: '2027-01-10',
        quantidade_adultos: 1,
        valor_total: '100.00',
        detalhamento_diarias: [],
        status: 'confirmada',
        token_fnrh: `token-${codigo}`,
      })
    }

    const hotel_periodo = 'hotel-periodo-a'

    beforeEach(async () => {
      await criar_reserva(hotel_periodo, 'P-1031', '2026-10-31')
      await criar_reserva(hotel_periodo, 'P-1101', '2026-11-01')
      await criar_reserva(hotel_periodo, 'P-1130', '2026-11-30')
      await criar_reserva(hotel_periodo, 'P-1201', '2026-12-01')
      await criar_reserva(hotel_b, 'B-1110', '2026-11-10')
    })

    function codigos(res: { data: { codigo: string }[] }) {
      return res.data.map(r => r.codigo).sort()
    }

    it('inclui os dois limites quando check_in_de e check_in_ate são informados', async () => {
      const res = await listar_use_case.execute({
        hotel_id: hotel_periodo,
        check_in_de: '2026-11-01',
        check_in_ate: '2026-11-30',
      })

      expect(codigos(res)).toEqual(['P-1101', 'P-1130'])
      expect(res.meta.total).toBe(2)
    })

    it('retorna check-ins a partir da data quando só check_in_de é informado', async () => {
      const res = await listar_use_case.execute({
        hotel_id: hotel_periodo,
        check_in_de: '2026-11-30',
      })

      expect(codigos(res)).toEqual(['P-1130', 'P-1201'])
    })

    it('retorna check-ins até a data quando só check_in_ate é informado', async () => {
      const res = await listar_use_case.execute({
        hotel_id: hotel_periodo,
        check_in_ate: '2026-11-01',
      })

      expect(codigos(res)).toEqual(['P-1031', 'P-1101'])
    })

    it('retorna lista vazia quando check_in_de é posterior a check_in_ate', async () => {
      const res = await listar_use_case.execute({
        hotel_id: hotel_periodo,
        check_in_de: '2026-12-01',
        check_in_ate: '2026-11-01',
      })

      expect(res.data).toEqual([])
      expect(res.meta.total).toBe(0)
    })

    it('nunca retorna reservas de outro hotel dentro do mesmo período', async () => {
      const res_a = await listar_use_case.execute({
        hotel_id: hotel_periodo,
        check_in_de: '2026-11-01',
        check_in_ate: '2026-11-30',
      })
      const res_b = await listar_use_case.execute({
        hotel_id: hotel_b,
        check_in_de: '2026-11-01',
        check_in_ate: '2026-11-30',
      })

      expect(codigos(res_a)).not.toContain('B-1110')
      expect(codigos(res_b)).toEqual(['B-1110'])
    })
  })
})
