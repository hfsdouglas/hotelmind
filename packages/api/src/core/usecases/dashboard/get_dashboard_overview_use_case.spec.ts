import type { ReservaStatus } from '@hotelmind/contracts'
import { beforeEach, describe, expect, it } from 'vitest'
import { InMemoryDashboardRepository } from '@/core/repositories/dashboard/in-memory/in_memory_dashboard_repository'
import { GetDashboardOverviewUseCase } from './get_dashboard_overview_use_case'

/**
 * Assumed in-memory fake (T10): public `reservations` and `rooms` arrays whose
 * records are supersets of the repository rows (`OccupyingReservationRow`,
 * `ActiveRoomRow`). The fake filters by `hotel_id` and applies the status and
 * date rules of `find_occupying_reservations` / `count_*`; the use case
 * aggregates.
 */
const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'
const DATE = '2026-11-28'

let sequence = 0

function make_reservation(
  overrides: Partial<{
    reserva_id: string
    hotel_id: string
    status: ReservaStatus
    check_in: string
    check_out: string
    quarto_id: string
    regime_id: string
    regime_titulo: string
    quantidade_adultos: number
    quantidade_criancas: number
    check_in_realizado_em: Date | null
    check_out_realizado_em: Date | null
  }> = {}
) {
  sequence += 1
  return {
    reserva_id: `reserva-${sequence}`,
    hotel_id: HOTEL_A,
    status: 'confirmada' as ReservaStatus,
    check_in: '2026-11-27',
    check_out: '2026-11-30',
    quarto_id: `quarto-${sequence}`,
    regime_id: 'regime-cafe',
    regime_titulo: 'Café da Manhã',
    quantidade_adultos: 2,
    quantidade_criancas: 0,
    check_in_realizado_em: null,
    check_out_realizado_em: null,
    ...overrides,
  }
}

function make_room(
  overrides: Partial<{
    quarto_id: string
    hotel_id: string
    status: 'S' | 'N'
    categoria_id: string
    categoria_nome: string
    categoria_ativa: boolean
  }> = {}
) {
  sequence += 1
  return {
    quarto_id: `quarto-${sequence}`,
    hotel_id: HOTEL_A,
    status: 'S' as const,
    categoria_id: 'cat-standard',
    categoria_nome: 'Standard',
    categoria_ativa: true,
    ...overrides,
  }
}

describe('GetDashboardOverviewUseCase', () => {
  let repo: InMemoryDashboardRepository
  let use_case: GetDashboardOverviewUseCase

  beforeEach(() => {
    sequence = 0
    repo = new InMemoryDashboardRepository()
    use_case = new GetDashboardOverviewUseCase(repo)
  })

  function overview(hotel_id = HOTEL_A, date = DATE) {
    return use_case.execute({ hotel_id, date })
  }

  it('devolve a data consultada e zeros quando o hotel não tem dados', async () => {
    const result = await overview()

    expect(result).toEqual({
      date: DATE,
      check_ins: 0,
      check_outs: 0,
      confirmed_reservations: 0,
      total_guests: 0,
      total_children: 0,
      occupied_rooms: 0,
      available_rooms: 0,
      total_rooms: 0,
      occupancy_rate: 0,
      guests_by_meal_plan: [],
      rooms_by_category: [],
    })
  })

  describe('check-ins e check-outs realizados (CA05)', () => {
    it('conta 1 check-in para a reserva com check_in_realizado_em na data', async () => {
      repo.reservations.push(
        make_reservation({
          status: 'check_in',
          check_in_realizado_em: new Date('2026-11-28T14:00:00.000Z'),
        })
      )

      const result = await overview()

      expect(result.check_ins).toBe(1)
    })

    it('não conta check-in realizado ontem nem check-in ainda não realizado', async () => {
      repo.reservations.push(
        make_reservation({
          status: 'check_in',
          check_in_realizado_em: new Date('2026-11-27T14:00:00.000Z'),
        }),
        make_reservation({ status: 'confirmada', check_in_realizado_em: null })
      )

      const result = await overview()

      expect(result.check_ins).toBe(0)
    })

    it('conta 1 em check_ins e 1 em check_outs para check-in e check-out no mesmo dia', async () => {
      repo.reservations.push(
        make_reservation({
          status: 'check_out',
          check_in_realizado_em: new Date('2026-11-28T12:00:00.000Z'),
          check_out_realizado_em: new Date('2026-11-28T20:00:00.000Z'),
        })
      )

      const result = await overview()

      expect(result.check_ins).toBe(1)
      expect(result.check_outs).toBe(1)
    })

    it('conta o check-in realizado na data mesmo que a reserva já esteja em check_out', async () => {
      repo.reservations.push(
        make_reservation({
          status: 'check_out',
          check_in_realizado_em: new Date('2026-11-28T13:00:00.000Z'),
          check_out_realizado_em: new Date('2026-11-29T13:00:00.000Z'),
        })
      )

      const result = await overview()

      expect(result.check_ins).toBe(1)
      expect(result.check_outs).toBe(0)
    })

    it('conta vários check-outs realizados na data', async () => {
      repo.reservations.push(
        make_reservation({
          status: 'check_out',
          check_out_realizado_em: new Date('2026-11-28T10:00:00.000Z'),
        }),
        make_reservation({
          status: 'check_out',
          check_out_realizado_em: new Date('2026-11-28T15:00:00.000Z'),
        }),
        make_reservation({
          status: 'check_out',
          check_out_realizado_em: new Date('2026-11-27T15:00:00.000Z'),
        })
      )

      const result = await overview()

      expect(result.check_outs).toBe(2)
    })
  })

  describe('janela do dia em -03:00 (CA06)', () => {
    it.each([
      ['2026-11-28T02:00:00.000Z', 0],
      ['2026-11-28T02:59:59.999Z', 0],
      ['2026-11-28T03:00:00.000Z', 1],
      ['2026-11-29T02:00:00.000Z', 1],
      ['2026-11-29T02:59:59.999Z', 1],
      ['2026-11-29T03:00:00.000Z', 0],
    ])('check_in_realizado_em %s conta %i para a data', async (instant, expected) => {
      repo.reservations.push(
        make_reservation({
          status: 'check_in',
          check_in_realizado_em: new Date(instant),
        })
      )

      const result = await overview()

      expect(result.check_ins).toBe(expected)
    })

    it('aplica a mesma janela a check_out_realizado_em', async () => {
      repo.reservations.push(
        make_reservation({
          status: 'check_out',
          check_out_realizado_em: new Date('2026-11-28T02:00:00.000Z'),
        }),
        make_reservation({
          status: 'check_out',
          check_out_realizado_em: new Date('2026-11-29T02:00:00.000Z'),
        })
      )

      const result = await overview()

      expect(result.check_outs).toBe(1)
    })
  })

  describe('hóspedes e regimes das reservas hospedadas (RF06, RF07, CA07)', () => {
    it('soma adultos e crianças das reservas que cobrem a data', async () => {
      repo.reservations.push(
        make_reservation({ quantidade_adultos: 2, quantidade_criancas: 1 }),
        make_reservation({
          status: 'check_in',
          quantidade_adultos: 3,
          quantidade_criancas: 2,
        })
      )

      const result = await overview()

      expect(result.total_guests).toBe(8)
      expect(result.total_children).toBe(3)
    })

    it.each([
      'a_confirmar',
      'confirmada',
      'check_in',
      'check_out',
    ] as const)('inclui reserva %s que cobre a data', async status => {
      repo.reservations.push(
        make_reservation({ status, quantidade_adultos: 2 })
      )

      const result = await overview()

      expect(result.total_guests).toBe(2)
      expect(result.occupied_rooms).toBe(1)
    })

    it.each([
      'cancelada',
      'no_show',
    ] as const)('ignora reserva %s que cobre a data em pessoas, regimes e quartos', async status => {
      repo.rooms.push(make_room({ quarto_id: 'quarto-x' }))
      repo.reservations.push(
        make_reservation({
          status,
          quarto_id: 'quarto-x',
          quantidade_adultos: 2,
          quantidade_criancas: 1,
        })
      )

      const result = await overview()

      expect(result.total_guests).toBe(0)
      expect(result.total_children).toBe(0)
      expect(result.guests_by_meal_plan).toEqual([])
      expect(result.occupied_rooms).toBe(0)
    })

    it('ignora reserva com check_out igual à data e inclui a com check_in igual à data', async () => {
      repo.reservations.push(
        make_reservation({
          check_in: '2026-11-26',
          check_out: DATE,
          quantidade_adultos: 2,
        }),
        make_reservation({
          check_in: DATE,
          check_out: '2026-11-29',
          quantidade_adultos: 3,
        })
      )

      const result = await overview()

      expect(result.total_guests).toBe(3)
      expect(result.occupied_rooms).toBe(1)
    })

    it('ignora reservas que começam depois da data', async () => {
      repo.reservations.push(
        make_reservation({ check_in: '2026-11-29', check_out: '2026-12-01' })
      )

      const result = await overview()

      expect(result.total_guests).toBe(0)
    })

    it('agrupa pessoas por regime ordenando por quantidade desc e depois por título', async () => {
      repo.reservations.push(
        make_reservation({
          regime_id: 'regime-meia',
          regime_titulo: 'Meia Pensão',
          quantidade_adultos: 2,
        }),
        make_reservation({
          regime_id: 'regime-cafe',
          regime_titulo: 'Café da Manhã',
          quantidade_adultos: 1,
          quantidade_criancas: 1,
        }),
        make_reservation({
          regime_id: 'regime-completa',
          regime_titulo: 'Pensão Completa',
          quantidade_adultos: 3,
        }),
        make_reservation({
          regime_id: 'regime-completa',
          regime_titulo: 'Pensão Completa',
          quantidade_adultos: 1,
          quantidade_criancas: 1,
        })
      )

      const result = await overview()

      expect(result.guests_by_meal_plan).toEqual([
        {
          meal_plan_id: 'regime-completa',
          title: 'Pensão Completa',
          quantity: 5,
        },
        { meal_plan_id: 'regime-cafe', title: 'Café da Manhã', quantity: 2 },
        { meal_plan_id: 'regime-meia', title: 'Meia Pensão', quantity: 2 },
      ])
    })
  })

  describe('ocupação de quartos (RF08, CA08)', () => {
    it('com 10 quartos ativos e 4 ocupados devolve 4 ocupados, 6 disponíveis e taxa 40', async () => {
      for (let i = 1; i <= 10; i++) {
        repo.rooms.push(make_room({ quarto_id: `q-${i}` }))
      }
      for (let i = 1; i <= 4; i++) {
        repo.reservations.push(make_reservation({ quarto_id: `q-${i}` }))
      }

      const result = await overview()

      expect(result).toMatchObject({
        total_rooms: 10,
        occupied_rooms: 4,
        available_rooms: 6,
        occupancy_rate: 40,
      })
    })

    it('devolve taxa 0 sem erro quando o hotel não tem quartos ativos', async () => {
      repo.reservations.push(make_reservation({ quarto_id: 'q-inexistente' }))

      const result = await overview()

      expect(result.total_rooms).toBe(0)
      expect(result.available_rooms).toBe(0)
      expect(result.occupancy_rate).toBe(0)
    })

    it('não conta quarto inativo no total', async () => {
      repo.rooms.push(
        make_room({ quarto_id: 'q-1' }),
        make_room({ quarto_id: 'q-2', status: 'N' })
      )

      const result = await overview()

      expect(result.total_rooms).toBe(1)
      expect(result.available_rooms).toBe(1)
    })

    it('conta quartos ocupados distintos', async () => {
      repo.rooms.push(
        make_room({ quarto_id: 'q-1' }),
        make_room({ quarto_id: 'q-2' })
      )
      repo.reservations.push(
        make_reservation({ quarto_id: 'q-1', check_in: '2026-11-27' }),
        make_reservation({ quarto_id: 'q-1', check_in: '2026-11-28' })
      )

      const result = await overview()

      expect(result.occupied_rooms).toBe(1)
      expect(result.available_rooms).toBe(1)
      expect(result.occupancy_rate).toBe(50)
    })

    it('arredonda a taxa de ocupação', async () => {
      repo.rooms.push(
        make_room({ quarto_id: 'q-1' }),
        make_room({ quarto_id: 'q-2' }),
        make_room({ quarto_id: 'q-3' })
      )
      repo.reservations.push(
        make_reservation({ quarto_id: 'q-1' }),
        make_reservation({ quarto_id: 'q-2' })
      )

      const result = await overview()

      expect(result.occupancy_rate).toBe(67)
    })

    it('nunca devolve disponíveis negativos', async () => {
      repo.rooms.push(make_room({ quarto_id: 'q-1' }))
      repo.reservations.push(
        make_reservation({ quarto_id: 'q-1' }),
        make_reservation({ quarto_id: 'q-2' })
      )

      const result = await overview()

      expect(result.occupied_rooms).toBe(2)
      expect(result.available_rooms).toBe(0)
    })
  })

  describe('quartos ocupados por categoria (RF09, CA09)', () => {
    it('lista as categorias ativas com quarto ativo, inclusive as sem ocupação, ordenadas pelo nome', async () => {
      repo.rooms.push(
        make_room({
          quarto_id: 'q-std',
          categoria_id: 'cat-std',
          categoria_nome: 'Standard',
        }),
        make_room({
          quarto_id: 'q-lux-1',
          categoria_id: 'cat-lux',
          categoria_nome: 'Luxo',
        }),
        make_room({
          quarto_id: 'q-lux-2',
          categoria_id: 'cat-lux',
          categoria_nome: 'Luxo',
        }),
        make_room({
          quarto_id: 'q-dlx',
          categoria_id: 'cat-dlx',
          categoria_nome: 'Deluxe',
        })
      )
      repo.reservations.push(
        make_reservation({ quarto_id: 'q-lux-1' }),
        make_reservation({ quarto_id: 'q-lux-2' }),
        make_reservation({ quarto_id: 'q-std' })
      )

      const result = await overview()

      expect(result.rooms_by_category).toEqual([
        { category_id: 'cat-dlx', name: 'Deluxe', quantity: 0 },
        { category_id: 'cat-lux', name: 'Luxo', quantity: 2 },
        { category_id: 'cat-std', name: 'Standard', quantity: 1 },
      ])
    })

    it('deixa de fora categoria inativa e categoria sem quarto ativo', async () => {
      repo.rooms.push(
        make_room({
          quarto_id: 'q-std',
          categoria_id: 'cat-std',
          categoria_nome: 'Standard',
        }),
        make_room({
          quarto_id: 'q-old',
          categoria_id: 'cat-old',
          categoria_nome: 'Antiga',
          categoria_ativa: false,
        }),
        make_room({
          quarto_id: 'q-reforma',
          categoria_id: 'cat-reforma',
          categoria_nome: 'Em Reforma',
          status: 'N',
        })
      )

      const result = await overview()

      expect(result.rooms_by_category).toEqual([
        { category_id: 'cat-std', name: 'Standard', quantity: 0 },
      ])
    })
  })

  describe('reservas confirmadas para a data (RF10, CA10)', () => {
    it('conta só reservas confirmada com check_in igual à data', async () => {
      repo.reservations.push(
        make_reservation({
          status: 'confirmada',
          check_in: DATE,
          check_out: '2026-11-30',
        }),
        make_reservation({
          status: 'confirmada',
          check_in: DATE,
          check_out: '2026-11-29',
        }),
        make_reservation({
          status: 'a_confirmar',
          check_in: DATE,
          check_out: '2026-11-30',
        }),
        make_reservation({
          status: 'check_in',
          check_in: DATE,
          check_out: '2026-11-30',
        }),
        make_reservation({
          status: 'confirmada',
          check_in: '2026-11-27',
          check_out: '2026-11-30',
        }),
        make_reservation({
          status: 'confirmada',
          check_in: '2026-11-29',
          check_out: '2026-11-30',
        })
      )

      const result = await overview()

      expect(result.confirmed_reservations).toBe(2)
    })
  })

  describe('isolamento entre hotéis (CA12)', () => {
    it('dados do hotel B nunca afetam o dashboard do hotel A', async () => {
      repo.rooms.push(
        make_room({
          quarto_id: 'q-a',
          hotel_id: HOTEL_A,
          categoria_id: 'cat-a',
          categoria_nome: 'Suíte A',
        }),
        make_room({
          quarto_id: 'q-b',
          hotel_id: HOTEL_B,
          categoria_id: 'cat-b',
          categoria_nome: 'Suíte B',
        })
      )
      repo.reservations.push(
        make_reservation({
          hotel_id: HOTEL_B,
          status: 'check_in',
          quarto_id: 'q-b',
          check_in: DATE,
          check_in_realizado_em: new Date('2026-11-28T14:00:00.000Z'),
          check_out_realizado_em: new Date('2026-11-28T15:00:00.000Z'),
          quantidade_adultos: 4,
          quantidade_criancas: 2,
        }),
        make_reservation({
          hotel_id: HOTEL_B,
          status: 'confirmada',
          quarto_id: 'q-b',
          check_in: DATE,
        })
      )

      const result = await overview(HOTEL_A)

      expect(result).toEqual({
        date: DATE,
        check_ins: 0,
        check_outs: 0,
        confirmed_reservations: 0,
        total_guests: 0,
        total_children: 0,
        occupied_rooms: 0,
        available_rooms: 1,
        total_rooms: 1,
        occupancy_rate: 0,
        guests_by_meal_plan: [],
        rooms_by_category: [
          { category_id: 'cat-a', name: 'Suíte A', quantity: 0 },
        ],
      })
    })

    it('o hotel B vê apenas os próprios dados', async () => {
      repo.rooms.push(
        make_room({ quarto_id: 'q-a', hotel_id: HOTEL_A }),
        make_room({ quarto_id: 'q-b', hotel_id: HOTEL_B })
      )
      repo.reservations.push(
        make_reservation({
          hotel_id: HOTEL_B,
          status: 'check_in',
          quarto_id: 'q-b',
          check_in_realizado_em: new Date('2026-11-28T14:00:00.000Z'),
        }),
        make_reservation({ hotel_id: HOTEL_A, quarto_id: 'q-a' })
      )

      const result = await overview(HOTEL_B)

      expect(result.check_ins).toBe(1)
      expect(result.total_rooms).toBe(1)
      expect(result.occupied_rooms).toBe(1)
      expect(result.total_guests).toBe(2)
    })
  })
})
