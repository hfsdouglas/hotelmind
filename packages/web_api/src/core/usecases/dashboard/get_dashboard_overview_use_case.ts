import type {
  DashboardMealPlanItem,
  DashboardOverview,
  DashboardRoomCategoryItem,
} from '@hotelmind/contracts'
import type {
  ActiveRoomRow,
  IDashboardRepository,
  OccupyingReservationRow,
} from '@/core/repositories/dashboard/dashboard.repository'
import { hotel_day_window } from '@/core/utils/hotel_day_window'

export interface GetDashboardOverviewInput {
  hotel_id: string
  /** `YYYY-MM-DD` in the hotel time zone. */
  date: string
}

function by_name(a: string, b: string): number {
  return a.localeCompare(b, 'pt-BR')
}

export class GetDashboardOverviewUseCase {
  constructor(private readonly dashboard_repo: IDashboardRepository) {}

  async execute(input: GetDashboardOverviewInput): Promise<DashboardOverview> {
    const { hotel_id, date } = input
    const { start, end } = hotel_day_window(date)

    const [check_ins, check_outs, occupying, confirmed_reservations, rooms] =
      await Promise.all([
        this.dashboard_repo.count_realized(hotel_id, 'check_in', start, end),
        this.dashboard_repo.count_realized(hotel_id, 'check_out', start, end),
        this.dashboard_repo.find_occupying_reservations(hotel_id, date),
        this.dashboard_repo.count_confirmed_arrivals(hotel_id, date),
        this.dashboard_repo.find_active_rooms(hotel_id),
      ])

    const occupied_ids = new Set(occupying.map(r => r.quarto_id))
    const occupied_rooms = occupied_ids.size
    // RF08: every active room counts, whatever its category status.
    const total_rooms = rooms.length

    return {
      date,
      check_ins,
      check_outs,
      confirmed_reservations,
      total_hospedes: occupying.reduce(
        (sum, r) => sum + r.quantidade_adultos + r.quantidade_criancas,
        0
      ),
      total_children: occupying.reduce(
        (sum, r) => sum + r.quantidade_criancas,
        0
      ),
      occupied_rooms,
      available_rooms: Math.max(total_rooms - occupied_rooms, 0),
      total_rooms,
      occupancy_rate:
        total_rooms === 0
          ? 0
          : Math.round((occupied_rooms / total_rooms) * 100),
      hospedes_by_meal_plan: this.group_by_meal_plan(occupying),
      rooms_by_category: this.group_by_category(rooms, occupied_ids),
    }
  }

  private group_by_meal_plan(
    occupying: OccupyingReservationRow[]
  ): DashboardMealPlanItem[] {
    const plans = new Map<string, DashboardMealPlanItem>()
    for (const r of occupying) {
      const item = plans.get(r.regime_id) ?? {
        meal_plan_id: r.regime_id,
        title: r.regime_titulo,
        cor_pulseira: r.regime_cor_pulseira,
        quantity: 0,
      }
      item.quantity += r.quantidade_adultos + r.quantidade_criancas
      plans.set(r.regime_id, item)
    }
    return [...plans.values()]
      .filter(item => item.quantity > 0)
      .sort((a, b) => b.quantity - a.quantity || by_name(a.title, b.title))
  }

  private group_by_category(
    rooms: ActiveRoomRow[],
    occupied_ids: Set<string>
  ): DashboardRoomCategoryItem[] {
    const categories = new Map<string, DashboardRoomCategoryItem>()
    for (const room of rooms) {
      if (!room.categoria_ativa) continue
      const item = categories.get(room.categoria_id) ?? {
        category_id: room.categoria_id,
        name: room.categoria_nome,
        quantity: 0,
      }
      if (occupied_ids.has(room.quarto_id)) item.quantity += 1
      categories.set(room.categoria_id, item)
    }
    return [...categories.values()].sort((a, b) => by_name(a.name, b.name))
  }
}
