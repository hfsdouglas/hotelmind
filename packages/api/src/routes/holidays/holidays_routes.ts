import {
  HolidayServiceUnavailableError,
  HolidayYearInvalidError,
} from '@/core/errors/holiday_errors'
import { HolidayLookupRepository } from '@/core/repositories'
import { ListHolidaysUseCase } from '@/core/usecases/holidays/list_holidays_use_case'
import {
  holiday_error_schema,
  holidays_response_schema,
  list_holidays_params_schema,
} from '@/schemas/holidays/list_holidays_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

/**
 * National holidays are public data: reads and writes no hotel data and
 * accepts no hotel_id. The repository instance holds the per-year cache.
 */
export async function holidays_routes(app: FastifyTypedInstance) {
  const list_holidays_use_case = new ListHolidaysUseCase(
    new HolidayLookupRepository()
  )

  app.get(
    '/holidays/:year',
    {
      onRequest: [app.authenticate],
      config: {
        rateLimit: {
          max: 60,
          timeWindow: '1 minute',
        },
      },
      schema: {
        tags: ['Holidays'],
        summary: 'Listar feriados nacionais do ano',
        params: list_holidays_params_schema,
        response: {
          200: holidays_response_schema,
          400: holiday_error_schema,
          401: holiday_error_schema,
          429: holiday_error_schema,
          503: holiday_error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const data = await list_holidays_use_case.execute(request.params.year)
        return reply.status(200).send({ data })
      } catch (err) {
        if (err instanceof HolidayYearInvalidError) {
          return reply.status(400).send({ message: err.message })
        }
        if (err instanceof HolidayServiceUnavailableError) {
          return reply.status(503).send({ message: err.message })
        }
        throw err
      }
    }
  )
}
