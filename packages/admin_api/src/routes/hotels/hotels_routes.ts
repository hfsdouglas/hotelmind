import { z } from 'zod'
import { publish_hotel_created } from '@/broker/messages/hotel/hotel_created'
import { AddressValidationError } from '@/core/errors/address_errors'
import { HotelNotFoundError } from '@/core/errors/hotel_not_found_error'
import { HotelUserRepository } from '@/core/repositories'
import { PostgresHotelRepository } from '@/core/repositories/hotels/implementation/postgres_hotel_repository'
import { PostgresRouteRepository } from '@/core/repositories/routes/implementation/postgres_route_repository'
import { CreateHotelUseCase } from '@/core/usecases/hotels/create_hotel_use_case'
import { UpdateHotelUseCase } from '@/core/usecases/hotels/update_hotel_use_case'
import { db } from '@/lib/prisma'
import {
  error_schema,
  hotel_body_schema,
  hotel_response_schema,
  hotel_update_schema,
  hotel_usuarios_response_schema,
  hotels_list_schema,
} from '@/schemas/hotels/hotels_schema'
import {
  hotel_routes_body_schema,
  hotel_routes_response_schema,
} from '@/schemas/routes/routes_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

const pagination_query = z.object({
  pagina: z.coerce.number().min(1).default(1),
  limite: z.coerce.number().min(1).max(250).default(50),
  busca: z.string().optional(),
  ordenar_por: z.string().optional(),
  direcao: z.enum(['asc', 'desc']).default('asc'),
  status: z.enum(['S', 'N']).optional(),
})

export async function admin_hotels_routes(app: FastifyTypedInstance) {
  const hotelRepo = new PostgresHotelRepository(db)
  const routeRepo = new PostgresRouteRepository(db)
  const hotel_user_repository = new HotelUserRepository()
  const create_hotel_use_case = new CreateHotelUseCase(hotelRepo)
  const update_hotel_use_case = new UpdateHotelUseCase(hotelRepo)

  app.get(
    '/hoteis',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Hotéis'],
        summary: 'Listar hotéis',
        querystring: pagination_query,
        response: { 200: hotels_list_schema },
      },
    },
    async (request, reply) => {
      const result = await hotelRepo.list(request.query)
      return reply.status(200).send(result)
    }
  )

  app.post(
    '/hoteis',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Hotéis'],
        summary: 'Criar hotel',
        body: hotel_body_schema,
        response: {
          201: hotel_response_schema,
          400: error_schema,
          409: error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const hotel = await create_hotel_use_case.execute(request.body)
        await publish_hotel_created(hotel)
        return reply.status(201).send(hotel)
      } catch (error) {
        if (error instanceof AddressValidationError) {
          return reply.status(400).send({ message: error.message })
        }
        return reply
          .status(409)
          .send({ message: 'CNPJ ou e-mail já cadastrado.' })
      }
    }
  )

  app.get(
    '/hoteis/:id',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Hotéis'],
        summary: 'Buscar hotel por ID',
        params: z.object({ id: z.string() }),
        response: { 200: hotel_response_schema, 404: error_schema },
      },
    },
    async (request, reply) => {
      const hotel = await hotelRepo.findById(request.params.id)
      if (!hotel)
        return reply.status(404).send({ message: 'Hotel não encontrado.' })
      return reply.status(200).send(hotel)
    }
  )

  app.put(
    '/hoteis/:id',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Hotéis'],
        summary: 'Atualizar hotel',
        params: z.object({ id: z.string() }),
        body: hotel_update_schema,
        response: {
          200: hotel_response_schema,
          400: error_schema,
          404: error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const hotel = await update_hotel_use_case.execute(
          request.params.id,
          request.body
        )
        return reply.status(200).send(hotel)
      } catch (error) {
        if (error instanceof AddressValidationError) {
          return reply.status(400).send({ message: error.message })
        }
        if (error instanceof HotelNotFoundError) {
          return reply.status(404).send({ message: error.message })
        }
        throw error
      }
    }
  )

  app.delete(
    '/hoteis/:id',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Hotéis'],
        summary: 'Deletar hotel',
        params: z.object({ id: z.string() }),
        response: { 204: z.null(), 404: error_schema },
      },
    },
    async (request, reply) => {
      const hotel = await hotelRepo.findById(request.params.id)
      if (!hotel)
        return reply.status(404).send({ message: 'Hotel não encontrado.' })
      await hotelRepo.delete(request.params.id)
      return reply.status(204).send(null)
    }
  )

  app.get(
    '/hoteis/:id/rotas',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Hotéis'],
        summary: 'Listar rotas do hotel',
        params: z.object({ id: z.string() }),
        response: { 200: hotel_routes_response_schema, 404: error_schema },
      },
    },
    async (request, reply) => {
      const hotel = await hotelRepo.findById(request.params.id)
      if (!hotel)
        return reply.status(404).send({ message: 'Hotel não encontrado.' })
      const rotas = await routeRepo.findHotelRoutes(request.params.id)
      return reply.status(200).send(rotas)
    }
  )

  app.put(
    '/hoteis/:id/rotas',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Hotéis'],
        summary: 'Atualizar rotas do hotel',
        params: z.object({ id: z.string() }),
        body: hotel_routes_body_schema,
        response: { 204: z.null(), 404: error_schema },
      },
    },
    async (request, reply) => {
      const hotel = await hotelRepo.findById(request.params.id)
      if (!hotel)
        return reply.status(404).send({ message: 'Hotel não encontrado.' })
      await routeRepo.setHotelRoutes(request.params.id, request.body.rota_ids)
      return reply.status(204).send(null)
    }
  )

  app.get(
    '/hoteis/:id/usuarios',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Hotéis'],
        summary: 'Listar usuários do hotel',
        params: z.object({ id: z.string() }),
        response: { 200: hotel_usuarios_response_schema, 404: error_schema },
      },
    },
    async (request, reply) => {
      const hotel = await hotelRepo.findById(request.params.id)
      if (!hotel)
        return reply.status(404).send({ message: 'Hotel não encontrado.' })
      const usuarios = await hotel_user_repository.list(request.params.id)
      return reply.status(200).send(usuarios)
    }
  )
}
