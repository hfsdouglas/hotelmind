import { z } from 'zod'
import { AddressValidationError } from '@/core/errors/address_errors'
import {
  GuestDocumentConflictError,
  GuestLinkedToQuotesError,
  GuestLinkedToReservationsError,
  GuestNotFoundError,
  GuestValidationError,
} from '@/core/errors/guest_errors'
import { PostgresGuestAddressRepository } from '@/core/repositories/guest_addresses/implementation/postgres_guest_address_repository'
import { PostgresGuestRepository } from '@/core/repositories/guests/implementation/postgres_guest_repository'
import { CreateGuestUseCase } from '@/core/usecases/guests/create_guest_use_case'
import { DeleteGuestUseCase } from '@/core/usecases/guests/delete_guest_use_case'
import { GetGuestUseCase } from '@/core/usecases/guests/get_guest_use_case'
import { ListGuestsUseCase } from '@/core/usecases/guests/list_guests_use_case'
import { LookupGuestByContactUseCase } from '@/core/usecases/guests/lookup_guest_by_contact_use_case'
import { UpdateGuestUseCase } from '@/core/usecases/guests/update_guest_use_case'
import { db } from '@/lib/prisma'
import {
  create_guest_body_schema,
  create_guest_response_schema,
} from '@/schemas/guests/create_guest_schema'
import { delete_guest_params_schema } from '@/schemas/guests/delete_guest_schema'
import {
  get_guest_params_schema,
  get_guest_response_schema,
} from '@/schemas/guests/get_guest_schema'
import { error_schema } from '@/schemas/guests/guest_schema'
import {
  list_guests_query_schema,
  list_guests_response_schema,
} from '@/schemas/guests/list_guests_schema'
import {
  lookup_guest_query_schema,
  lookup_guest_response_schema,
} from '@/schemas/guests/lookup_guest_schema'
import {
  update_guest_body_schema,
  update_guest_params_schema,
  update_guest_response_schema,
} from '@/schemas/guests/update_guest_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

const TAGS = ['Hóspedes']

function guest_error_status(err: unknown): 400 | 404 | 409 | null {
  if (err instanceof GuestValidationError) return 400
  if (err instanceof AddressValidationError) return 400
  if (err instanceof GuestNotFoundError) return 404
  if (err instanceof GuestDocumentConflictError) return 409
  if (err instanceof GuestLinkedToReservationsError) return 409
  if (err instanceof GuestLinkedToQuotesError) return 409
  return null
}

export async function guests_routes(app: FastifyTypedInstance) {
  const repository = new PostgresGuestRepository(db)
  const address_repository = new PostgresGuestAddressRepository(db)
  const list_use_case = new ListGuestsUseCase(repository, address_repository)
  const get_use_case = new GetGuestUseCase(repository, address_repository)
  const create_use_case = new CreateGuestUseCase(repository, address_repository)
  const update_use_case = new UpdateGuestUseCase(repository, address_repository)
  const delete_use_case = new DeleteGuestUseCase(repository, address_repository)
  const lookup_use_case = new LookupGuestByContactUseCase(
    repository,
    address_repository
  )

  app.get(
    '/guests',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Listar hóspedes',
        querystring: list_guests_query_schema,
        response: { 200: list_guests_response_schema, 401: error_schema },
      },
    },
    async (request, reply) => {
      const { hotelId } = request.user
      const result = await list_use_case.execute(hotelId, request.query)
      return reply.status(200).send(result)
    }
  )

  app.get(
    '/guests/lookup',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary:
          'Buscar hóspede por telefone ou e-mail (correspondência exata)',
        querystring: lookup_guest_query_schema,
        response: {
          200: lookup_guest_response_schema,
          400: error_schema,
          401: error_schema,
        },
      },
    },
    async (request, reply) => {
      const { hotelId } = request.user
      const { telefone, email } = request.query
      const result = await lookup_use_case.execute(hotelId, { telefone, email })
      return reply.status(200).send(result)
    }
  )

  app.get(
    '/guests/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Buscar hóspede por ID',
        params: get_guest_params_schema,
        response: {
          200: get_guest_response_schema,
          400: error_schema,
          401: error_schema,
          404: error_schema,
          409: error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const { hotelId } = request.user
        const guest = await get_use_case.execute(hotelId, request.params.id)
        return reply.status(200).send(guest)
      } catch (err) {
        const status = guest_error_status(err)
        if (status === null) throw err
        return reply.status(status).send({ message: (err as Error).message })
      }
    }
  )

  app.post(
    '/guests',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Criar hóspede',
        body: create_guest_body_schema,
        response: {
          201: create_guest_response_schema,
          400: error_schema,
          401: error_schema,
          404: error_schema,
          409: error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const { hotelId } = request.user
        const guest = await create_use_case.execute(hotelId, request.body)
        return reply.status(201).send(guest)
      } catch (err) {
        const status = guest_error_status(err)
        if (status === null) throw err
        return reply.status(status).send({ message: (err as Error).message })
      }
    }
  )

  app.put(
    '/guests/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Atualizar hóspede (substituição completa)',
        params: update_guest_params_schema,
        body: update_guest_body_schema,
        response: {
          200: update_guest_response_schema,
          400: error_schema,
          401: error_schema,
          404: error_schema,
          409: error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const { hotelId } = request.user
        const guest = await update_use_case.execute(
          hotelId,
          request.params.id,
          request.body
        )
        return reply.status(200).send(guest)
      } catch (err) {
        const status = guest_error_status(err)
        if (status === null) throw err
        return reply.status(status).send({ message: (err as Error).message })
      }
    }
  )

  app.delete(
    '/guests/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Excluir hóspede',
        params: delete_guest_params_schema,
        response: {
          204: z.null(),
          400: error_schema,
          401: error_schema,
          404: error_schema,
          409: error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const { hotelId } = request.user
        await delete_use_case.execute(hotelId, request.params.id)
        return reply.status(204).send(null)
      } catch (err) {
        const status = guest_error_status(err)
        if (status === null) throw err
        return reply.status(status).send({ message: (err as Error).message })
      }
    }
  )
}
