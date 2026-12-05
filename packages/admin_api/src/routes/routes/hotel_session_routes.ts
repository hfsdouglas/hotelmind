import { RouteRepository } from '@/core/repositories'
import { db } from '@/lib/prisma'
import {
  error_schema,
  hotel_routes_response_schema,
} from '@/schemas/routes/routes_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

/** Endpoints called by the hotel `web` app with its own session cookie. */
export async function hotel_session_routes(app: FastifyTypedInstance) {
  const route_repository = new RouteRepository(db)

  app.get(
    '/hotel/rotas',
    {
      onRequest: [app.authenticateHotel],
      schema: {
        tags: ['Hotel - Rotas'],
        summary: 'Listar rotas ativas do hotel da sessão',
        response: { 200: hotel_routes_response_schema, 401: error_schema },
      },
    },
    async (request, reply) => {
      const session = request.hotel_session
      if (!session) {
        return reply.status(401).send({ message: 'Não autenticado' })
      }
      const rotas = await route_repository.findActiveHotelRoutes(
        session.hotelId
      )
      return reply.status(200).send(rotas)
    }
  )
}
