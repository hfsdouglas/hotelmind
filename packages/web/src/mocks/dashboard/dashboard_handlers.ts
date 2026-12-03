import type { DashboardOverview } from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'

const BASE_URL = 'http://localhost:3000'

/** Deterministic overview that varies with the day of the month of `date`. */
export function make_dashboard_overview(date: string): DashboardOverview {
  const day = Number(date.slice(8, 10)) || 1
  const variation = day % 10
  const total_rooms = 30
  const occupied_rooms = 18 + (variation % 5)
  const meal_plans = [
    {
      meal_plan_id: 'regime-cafe',
      title: 'Café da Manhã',
      quantity: 20 + variation,
    },
    {
      meal_plan_id: 'regime-meia',
      title: 'Meia Pensão',
      quantity: 12 + (variation % 4),
    },
    {
      meal_plan_id: 'regime-completa',
      title: 'Pensão Completa',
      quantity: 8 + (variation % 3),
    },
  ]
  const total_guests = meal_plans.reduce((sum, item) => sum + item.quantity, 0)

  return {
    date,
    check_ins: 3 + (variation % 4),
    check_outs: 2 + (variation % 3),
    confirmed_reservations: 10 + variation,
    total_guests,
    total_children: 5 + (variation % 3),
    occupied_rooms,
    available_rooms: total_rooms - occupied_rooms,
    total_rooms,
    occupancy_rate: Math.round((occupied_rooms / total_rooms) * 100),
    guests_by_meal_plan: meal_plans,
    rooms_by_category: [
      { category_id: 'cat-deluxe', name: 'Deluxe', quantity: 6 },
      { category_id: 'cat-standard', name: 'Standard', quantity: 9 },
      {
        category_id: 'cat-suite',
        name: 'Suíte',
        quantity: occupied_rooms - 15,
      },
    ],
  }
}

function today_iso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export const dashboard_handlers = [
  http.get(`${BASE_URL}/dashboard/overview`, ({ request }) => {
    const date = new URL(request.url).searchParams.get('date') || today_iso()
    return HttpResponse.json(make_dashboard_overview(date))
  }),
]
