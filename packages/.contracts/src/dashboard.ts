export interface DashboardOverviewParams {
  /** `YYYY-MM-DD`; defaults to today in America/Sao_Paulo on the server. */
  date?: string
}

export interface DashboardMealPlanItem {
  meal_plan_id: string
  title: string
  cor_pulseira: string
  quantity: number
}

export interface DashboardRoomCategoryItem {
  category_id: string
  name: string
  quantity: number
}

export interface DashboardOverview {
  date: string
  check_ins: number
  check_outs: number
  confirmed_reservations: number
  total_hospedes: number
  total_children: number
  occupied_rooms: number
  available_rooms: number
  total_rooms: number
  occupancy_rate: number
  hospedes_by_meal_plan: DashboardMealPlanItem[]
  rooms_by_category: DashboardRoomCategoryItem[]
}
