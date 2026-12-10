import { z } from 'zod'
import { is_valid_iso_date } from '@/core/entities/tarifario'

export const get_dashboard_overview_query_schema = z
  .object({
    date: z
      .string()
      .refine(is_valid_iso_date, 'Data inválida. Use o formato AAAA-MM-DD.')
      .optional(),
  })
  .strict()

export type GetDashboardOverviewQuery = z.infer<
  typeof get_dashboard_overview_query_schema
>

const meal_plan_item_schema = z.object({
  meal_plan_id: z.string(),
  title: z.string(),
  cor_pulseira: z.string(),
  quantity: z.number(),
})

const room_category_item_schema = z.object({
  category_id: z.string(),
  name: z.string(),
  quantity: z.number(),
})

export const dashboard_overview_response_schema = z.object({
  date: z.string(),
  check_ins: z.number(),
  check_outs: z.number(),
  confirmed_reservations: z.number(),
  total_hospedes: z.number(),
  total_children: z.number(),
  occupied_rooms: z.number(),
  available_rooms: z.number(),
  total_rooms: z.number(),
  occupancy_rate: z.number(),
  hospedes_by_meal_plan: z.array(meal_plan_item_schema),
  rooms_by_category: z.array(room_category_item_schema),
})

export type DashboardOverviewResponse = z.infer<
  typeof dashboard_overview_response_schema
>

export const dashboard_error_response_schema = z.object({
  message: z.string(),
})

export const get_dashboard_overview_schema = {
  tags: ['Dashboard'],
  querystring: get_dashboard_overview_query_schema,
  response: {
    200: dashboard_overview_response_schema,
    401: dashboard_error_response_schema,
  },
}
