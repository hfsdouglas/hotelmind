import { PostgresDashboardRepository } from '@/core/repositories/dashboard/implementation/postgres_dashboard_repository'
import { GetDashboardOverviewUseCase } from '@/core/usecases/dashboard/get_dashboard_overview_use_case'
import { today_in_hotel_timezone } from '@/core/utils/hotel_day_window'
import { db } from '@/lib/prisma'
import { get_dashboard_overview_schema } from '@/schemas/dashboard/get_dashboard_overview_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function dashboard_routes(app: FastifyTypedInstance) {
  const dashboard_repository = new PostgresDashboardRepository(db)
  const get_overview_use_case = new GetDashboardOverviewUseCase(
    dashboard_repository
  )

  app.get(
    '/dashboard/overview',
    {
      onRequest: [app.authenticate],
      schema: get_dashboard_overview_schema,
    },
    async (request, reply) => {
      const overview = await get_overview_use_case.execute({
        hotel_id: request.user.hotelId,
        date: request.query.date ?? today_in_hotel_timezone(),
      })
      return reply.status(200).send(overview)
    }
  )
}
