import { z } from 'zod'
import type { User } from '@/core/entities/user'
import { AddressValidationError } from '@/core/errors/address_errors'
import { UserNotFoundError } from '@/core/errors/authentication_error'
import { UserConflictError } from '@/core/errors/user_errors'
import { UserRepository } from '@/core/repositories'
import { CreateUserUseCase } from '@/core/usecases/users/create_user_use_case'
import { UpdateUserUseCase } from '@/core/usecases/users/update_user_use_case'
import { BcryptPasswordHasher } from '@/lib/bcrypt_password_hasher'
import { db } from '@/lib/prisma'
import {
  error_schema,
  user_body_schema,
  user_response_schema,
  user_update_schema,
  users_list_schema,
  users_query_schema,
} from '@/schemas/users/users_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

function to_response(user: User) {
  return { ...user, nascimento: user.nascimento.toISOString().slice(0, 10) }
}

export async function admin_users_routes(app: FastifyTypedInstance) {
  const user_repository = new UserRepository(db)
  const password_hasher = new BcryptPasswordHasher()
  const create_user_use_case = new CreateUserUseCase(
    user_repository,
    password_hasher
  )
  const update_user_use_case = new UpdateUserUseCase(
    user_repository,
    password_hasher
  )

  app.get(
    '/usuarios',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Usuários'],
        summary: 'Listar usuários',
        querystring: users_query_schema,
        response: { 200: users_list_schema },
      },
    },
    async (request, reply) => {
      const result = await user_repository.list(request.query)
      return reply
        .status(200)
        .send({ ...result, data: result.data.map(to_response) })
    }
  )

  app.post(
    '/usuarios',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Usuários'],
        summary: 'Criar usuário',
        body: user_body_schema,
        response: {
          201: user_response_schema,
          400: error_schema,
          409: error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const user = await create_user_use_case.execute(request.body)
        return reply.status(201).send(to_response(user))
      } catch (error) {
        if (error instanceof AddressValidationError) {
          return reply.status(400).send({ message: error.message })
        }
        if (error instanceof UserConflictError) {
          return reply.status(409).send({ message: error.message })
        }
        throw error
      }
    }
  )

  app.get(
    '/usuarios/:id',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Usuários'],
        summary: 'Buscar usuário por ID',
        params: z.object({ id: z.string() }),
        response: { 200: user_response_schema, 404: error_schema },
      },
    },
    async (request, reply) => {
      const user = await user_repository.findById(request.params.id)
      if (!user)
        return reply.status(404).send({ message: 'Usuário não encontrado.' })
      return reply.status(200).send(to_response(user))
    }
  )

  app.put(
    '/usuarios/:id',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Usuários'],
        summary: 'Atualizar usuário',
        params: z.object({ id: z.string() }),
        body: user_update_schema,
        response: {
          200: user_response_schema,
          400: error_schema,
          404: error_schema,
          409: error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const user = await update_user_use_case.execute(
          request.params.id,
          request.body
        )
        return reply.status(200).send(to_response(user))
      } catch (error) {
        if (error instanceof AddressValidationError) {
          return reply.status(400).send({ message: error.message })
        }
        if (error instanceof UserNotFoundError) {
          return reply.status(404).send({ message: error.message })
        }
        if (error instanceof UserConflictError) {
          return reply.status(409).send({ message: error.message })
        }
        throw error
      }
    }
  )

  app.delete(
    '/usuarios/:id',
    {
      onRequest: [app.authenticateAdmin],
      schema: {
        tags: ['Admin - Usuários'],
        summary: 'Deletar usuário',
        params: z.object({ id: z.string() }),
        response: { 204: z.null(), 404: error_schema },
      },
    },
    async (request, reply) => {
      const user = await user_repository.findById(request.params.id)
      if (!user)
        return reply.status(404).send({ message: 'Usuário não encontrado.' })
      await user_repository.delete(request.params.id)
      return reply.status(204).send(null)
    }
  )
}
