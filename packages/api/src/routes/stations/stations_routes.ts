import { z } from 'zod'
import {
  StationConflictError,
  StationHasTablesError,
  StationNotFoundError,
  StationValidationError,
} from '@/core/errors/station_errors'
import { PostgresStationRepository } from '@/core/repositories/stations/implementation/postgres_station_repository'
import { ActivateStationUseCase } from '@/core/usecases/stations/activate_station_use_case'
import { CreateStationUseCase } from '@/core/usecases/stations/create_station_use_case'
import { DeactivateStationUseCase } from '@/core/usecases/stations/deactivate_station_use_case'
import { DeleteStationUseCase } from '@/core/usecases/stations/delete_station_use_case'
import { GetStationUseCase } from '@/core/usecases/stations/get_station_use_case'
import { ListStationsUseCase } from '@/core/usecases/stations/list_stations_use_case'
import { UpdateStationUseCase } from '@/core/usecases/stations/update_station_use_case'
import { db } from '@/lib/prisma'
import {
  create_station_body_schema,
  create_station_response_schema,
} from '@/schemas/stations/create_station_schema'
import { delete_station_params_schema } from '@/schemas/stations/delete_station_schema'
import {
  get_station_params_schema,
  get_station_response_schema,
} from '@/schemas/stations/get_station_schema'
import {
  list_stations_query_schema,
  list_stations_response_schema,
} from '@/schemas/stations/list_stations_schema'
import { error_schema } from '@/schemas/stations/station_schema'
import {
  station_status_params_schema,
  station_status_response_schema,
} from '@/schemas/stations/station_status_schema'
import {
  update_station_body_schema,
  update_station_params_schema,
  update_station_response_schema,
} from '@/schemas/stations/update_station_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

const TAGS = ['Estações']

function station_error_status(err: unknown): 400 | 404 | 409 | null {
  if (err instanceof StationValidationError) return 400
  if (err instanceof StationNotFoundError) return 404
  if (err instanceof StationConflictError) return 409
  if (err instanceof StationHasTablesError) return 409
  return null
}

function error_reply(err: unknown) {
  const status = station_error_status(err)
  if (status === null) throw err
  return { status, body: { message: (err as Error).message } }
}

export async function stations_routes(app: FastifyTypedInstance) {
  const repository = new PostgresStationRepository(db)
  const list_use_case = new ListStationsUseCase(repository)
  const get_use_case = new GetStationUseCase(repository)
  const create_use_case = new CreateStationUseCase(repository)
  const update_use_case = new UpdateStationUseCase(repository)
  const activate_use_case = new ActivateStationUseCase(repository)
  const deactivate_use_case = new DeactivateStationUseCase(repository)
  const delete_use_case = new DeleteStationUseCase(repository)

  const errors = {
    400: error_schema,
    401: error_schema,
    404: error_schema,
    409: error_schema,
  }

  app.get(
    '/stations',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Listar estações do PDV',
        querystring: list_stations_query_schema,
        response: {
          200: list_stations_response_schema,
          400: error_schema,
          401: error_schema,
        },
      },
    },
    async (request, reply) => {
      const { hotelId } = request.user
      const result = await list_use_case.execute(hotelId, request.query)
      return reply.status(200).send(result)
    }
  )

  app.get(
    '/stations/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Buscar estação com suas mesas',
        params: get_station_params_schema,
        response: { 200: get_station_response_schema, ...errors },
      },
    },
    async (request, reply) => {
      try {
        const { hotelId } = request.user
        const station = await get_use_case.execute(hotelId, request.params.id)
        return reply.status(200).send(station)
      } catch (err) {
        const { status, body } = error_reply(err)
        return reply.status(status).send(body)
      }
    }
  )

  app.post(
    '/stations',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Criar estação com suas mesas',
        body: create_station_body_schema,
        response: { 201: create_station_response_schema, ...errors },
      },
    },
    async (request, reply) => {
      try {
        const { hotelId } = request.user
        const station = await create_use_case.execute(hotelId, request.body)
        return reply.status(201).send(station)
      } catch (err) {
        const { status, body } = error_reply(err)
        return reply.status(status).send(body)
      }
    }
  )

  app.put(
    '/stations/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Atualizar estação e substituir suas mesas',
        params: update_station_params_schema,
        body: update_station_body_schema,
        response: { 200: update_station_response_schema, ...errors },
      },
    },
    async (request, reply) => {
      try {
        const { hotelId } = request.user
        const station = await update_use_case.execute(
          hotelId,
          request.params.id,
          request.body
        )
        return reply.status(200).send(station)
      } catch (err) {
        const { status, body } = error_reply(err)
        return reply.status(status).send(body)
      }
    }
  )

  app.patch(
    '/stations/:id/activate',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Ativar estação',
        params: station_status_params_schema,
        response: { 200: station_status_response_schema, ...errors },
      },
    },
    async (request, reply) => {
      try {
        const { hotelId } = request.user
        const station = await activate_use_case.execute(
          hotelId,
          request.params.id
        )
        return reply.status(200).send(station)
      } catch (err) {
        const { status, body } = error_reply(err)
        return reply.status(status).send(body)
      }
    }
  )

  app.patch(
    '/stations/:id/deactivate',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Desativar estação',
        params: station_status_params_schema,
        response: { 200: station_status_response_schema, ...errors },
      },
    },
    async (request, reply) => {
      try {
        const { hotelId } = request.user
        const station = await deactivate_use_case.execute(
          hotelId,
          request.params.id
        )
        return reply.status(200).send(station)
      } catch (err) {
        const { status, body } = error_reply(err)
        return reply.status(status).send(body)
      }
    }
  )

  app.delete(
    '/stations/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Excluir estação sem mesas',
        params: delete_station_params_schema,
        response: { 204: z.null(), ...errors },
      },
    },
    async (request, reply) => {
      try {
        const { hotelId } = request.user
        await delete_use_case.execute(hotelId, request.params.id)
        return reply.status(204).send(null)
      } catch (err) {
        const { status, body } = error_reply(err)
        return reply.status(status).send(body)
      }
    }
  )
}
