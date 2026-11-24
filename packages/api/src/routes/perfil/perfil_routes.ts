import { z } from 'zod'
import {
  AlteracaoSenhaEmSuporteError,
  AvatarInvalidoError,
  NovaSenhaIgualAtualError,
  SenhaAtualIncorretaError,
} from '@/core/errors/perfil_errors'
import { UsuarioNotFoundError } from '@/core/errors/usuario_errors'
import { PostgresUserRepository } from '@/core/repositories/users/implementation/postgres_user_repository'
import { GetPerfilUseCase } from '@/core/usecases/perfil/get_perfil_use_case'
import { UpdatePerfilUseCase } from '@/core/usecases/perfil/update_perfil_use_case'
import { BcryptPasswordHasher } from '@/lib/bcrypt_password_hasher'
import { db } from '@/lib/prisma'
import {
  perfil_response_schema,
  update_perfil_body_schema,
} from '@/schemas/perfil/perfil_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

const error_schema = z.object({ message: z.string() })

const PERFIL_BODY_LIMIT_BYTES = 2 * 1024 * 1024

export async function perfil_routes(app: FastifyTypedInstance) {
  const repo = new PostgresUserRepository(db)
  const get_use_case = new GetPerfilUseCase(repo)
  const update_use_case = new UpdatePerfilUseCase(
    repo,
    new BcryptPasswordHasher()
  )

  app.get(
    '/perfil',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Perfil'],
        summary: 'Buscar o perfil do usuário autenticado',
        response: {
          200: perfil_response_schema,
          401: error_schema,
          404: error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const { userId, hotelId } = request.user
        const perfil = await get_use_case.execute(userId, hotelId)
        return reply.status(200).send(perfil)
      } catch (err) {
        if (err instanceof UsuarioNotFoundError) {
          return reply.status(404).send({ message: err.message })
        }
        throw err
      }
    }
  )

  app.put(
    '/perfil',
    {
      onRequest: [app.authenticate],
      bodyLimit: PERFIL_BODY_LIMIT_BYTES,
      schema: {
        tags: ['Perfil'],
        summary: 'Atualizar foto e/ou senha do usuário autenticado',
        body: update_perfil_body_schema,
        response: {
          200: perfil_response_schema,
          400: error_schema,
          401: error_schema,
          403: error_schema,
          404: error_schema,
          413: error_schema,
          422: error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const { userId, hotelId, suporte } = request.user
        const { avatar, senha_atual, nova_senha } = request.body
        const perfil = await update_use_case.execute({
          userId,
          hotelId,
          emSuporte: Boolean(suporte),
          avatar,
          senhaAtual: senha_atual,
          novaSenha: nova_senha,
        })
        return reply.status(200).send(perfil)
      } catch (err) {
        if (err instanceof UsuarioNotFoundError) {
          return reply.status(404).send({ message: err.message })
        }
        if (err instanceof AlteracaoSenhaEmSuporteError) {
          return reply.status(403).send({ message: err.message })
        }
        if (
          err instanceof AvatarInvalidoError ||
          err instanceof SenhaAtualIncorretaError ||
          err instanceof NovaSenhaIgualAtualError
        ) {
          return reply.status(422).send({ message: err.message })
        }
        throw err
      }
    }
  )
}
