import { z } from 'zod'
import { AddressValidationError } from '@/core/errors/address_errors'
import {
  HospedeDocumentConflictError,
  HospedeNotFoundError,
  HospedeValidationError,
  VinculoHospedeedToQuotesError,
  VinculoHospedeedToReservationsError,
} from '@/core/errors/hospede_errors'
import { PostgresHospedeEnderecoRepository } from '@/core/repositories/hospede_enderecos/implementation/postgres_hospede_endereco_repository'
import { PostgresHospedeRepository } from '@/core/repositories/hospedes/implementation/postgres_hospede_repository'
import { CreateHospedeUseCase } from '@/core/usecases/hospedes/create_hospede_use_case'
import { DeleteHospedeUseCase } from '@/core/usecases/hospedes/delete_hospede_use_case'
import { GetHospedeUseCase } from '@/core/usecases/hospedes/get_hospede_use_case'
import { ListHospedesUseCase } from '@/core/usecases/hospedes/list_hospedes_use_case'
import { LookupHospedeByContatoUseCase } from '@/core/usecases/hospedes/lookup_hospede_by_contato_use_case'
import { UpdateHospedeUseCase } from '@/core/usecases/hospedes/update_hospede_use_case'
import { db } from '@/lib/prisma'
import {
  create_hospede_body_schema,
  create_hospede_response_schema,
} from '@/schemas/hospedes/create_hospede_schema'
import { delete_hospede_params_schema } from '@/schemas/hospedes/delete_hospede_schema'
import {
  get_hospede_params_schema,
  get_hospede_response_schema,
} from '@/schemas/hospedes/get_hospede_schema'
import { error_schema } from '@/schemas/hospedes/hospede_schema'
import {
  list_hospedes_query_schema,
  list_hospedes_response_schema,
} from '@/schemas/hospedes/list_hospedes_schema'
import {
  lookup_hospede_query_schema,
  lookup_hospede_response_schema,
} from '@/schemas/hospedes/lookup_hospede_schema'
import {
  update_hospede_body_schema,
  update_hospede_params_schema,
  update_hospede_response_schema,
} from '@/schemas/hospedes/update_hospede_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

const TAGS = ['Hóspedes']

function hospede_error_status(err: unknown): 400 | 404 | 409 | null {
  if (err instanceof HospedeValidationError) return 400
  if (err instanceof AddressValidationError) return 400
  if (err instanceof HospedeNotFoundError) return 404
  if (err instanceof HospedeDocumentConflictError) return 409
  if (err instanceof VinculoHospedeedToReservationsError) return 409
  if (err instanceof VinculoHospedeedToQuotesError) return 409
  return null
}

export async function hospedes_routes(app: FastifyTypedInstance) {
  const repository = new PostgresHospedeRepository(db)
  const address_repository = new PostgresHospedeEnderecoRepository(db)
  const list_use_case = new ListHospedesUseCase(repository, address_repository)
  const get_use_case = new GetHospedeUseCase(repository, address_repository)
  const create_use_case = new CreateHospedeUseCase(
    repository,
    address_repository
  )
  const update_use_case = new UpdateHospedeUseCase(
    repository,
    address_repository
  )
  const delete_use_case = new DeleteHospedeUseCase(
    repository,
    address_repository
  )
  const lookup_use_case = new LookupHospedeByContatoUseCase(
    repository,
    address_repository
  )

  app.get(
    '/hospedes',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Listar hóspedes',
        querystring: list_hospedes_query_schema,
        response: { 200: list_hospedes_response_schema, 401: error_schema },
      },
    },
    async (request, reply) => {
      const { hotelId } = request.user
      const result = await list_use_case.execute(hotelId, request.query)
      return reply.status(200).send(result)
    }
  )

  app.get(
    '/hospedes/lookup',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary:
          'Buscar hóspede por telefone ou e-mail (correspondência exata)',
        querystring: lookup_hospede_query_schema,
        response: {
          200: lookup_hospede_response_schema,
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
    '/hospedes/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Buscar hóspede por ID',
        params: get_hospede_params_schema,
        response: {
          200: get_hospede_response_schema,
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
        const hospede = await get_use_case.execute(hotelId, request.params.id)
        return reply.status(200).send(hospede)
      } catch (err) {
        const status = hospede_error_status(err)
        if (status === null) throw err
        return reply.status(status).send({ message: (err as Error).message })
      }
    }
  )

  app.post(
    '/hospedes',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Criar hóspede',
        body: create_hospede_body_schema,
        response: {
          201: create_hospede_response_schema,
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
        const hospede = await create_use_case.execute(hotelId, request.body)
        return reply.status(201).send(hospede)
      } catch (err) {
        const status = hospede_error_status(err)
        if (status === null) throw err
        return reply.status(status).send({ message: (err as Error).message })
      }
    }
  )

  app.put(
    '/hospedes/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Atualizar hóspede (substituição completa)',
        params: update_hospede_params_schema,
        body: update_hospede_body_schema,
        response: {
          200: update_hospede_response_schema,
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
        const hospede = await update_use_case.execute(
          hotelId,
          request.params.id,
          request.body
        )
        return reply.status(200).send(hospede)
      } catch (err) {
        const status = hospede_error_status(err)
        if (status === null) throw err
        return reply.status(status).send({ message: (err as Error).message })
      }
    }
  )

  app.delete(
    '/hospedes/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: TAGS,
        summary: 'Excluir hóspede',
        params: delete_hospede_params_schema,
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
        const status = hospede_error_status(err)
        if (status === null) throw err
        return reply.status(status).send({ message: (err as Error).message })
      }
    }
  )
}
