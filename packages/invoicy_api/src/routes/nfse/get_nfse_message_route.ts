import {
  NfseMensagemNotFoundError,
  NfseNotFoundError,
} from '@/core/errors/nfse_errors'
import { NfseMensagemRepository, NfseRepository } from '@/core/repositories'
import { GetNfseMessageUseCase } from '@/core/usecases/nfse/get_nfse_message.usecase'
import { db } from '@/lib/prisma'
import {
  error_response_schema,
  get_nfse_message_params_schema,
  nfse_mensagem_response_schema,
} from '@/schemas/nfse/get_nfse_message_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function get_nfse_message_route(app: FastifyTypedInstance) {
  app.get(
    '/nfse/:id/mensagens/:mensagem_id',
    {
      schema: {
        tags: ['NFS-e'],
        params: get_nfse_message_params_schema,
        response: {
          200: nfse_mensagem_response_schema,
          404: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const { id, mensagem_id } = request.params

      // Dependências
      const nfse_repository = new NfseRepository(db)
      const nfse_mensagem_repository = new NfseMensagemRepository(db)

      // Use case
      const get_nfse_message_use_case = new GetNfseMessageUseCase(
        nfse_repository,
        nfse_mensagem_repository
      )

      try {
        const mensagem = await get_nfse_message_use_case.execute(
          id,
          mensagem_id
        )

        return reply.status(200).send(mensagem)
      } catch (error) {
        if (
          error instanceof NfseNotFoundError ||
          error instanceof NfseMensagemNotFoundError
        )
          return reply.status(404).send({ message: error.message })
        throw error
      }
    }
  )
}
