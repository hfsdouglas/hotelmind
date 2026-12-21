import {
  NfceMensagemNotFoundError,
  NfceNotFoundError,
} from '@/core/errors/nfce_errors'
import { NfceMensagemRepository, NfceRepository } from '@/core/repositories'
import { GetNfceMessageUseCase } from '@/core/usecases/nfce/get_nfce_message.usecase'
import { db } from '@/lib/prisma'
import {
  error_response_schema,
  get_nfce_message_params_schema,
  nfce_mensagem_response_schema,
} from '@/schemas/nfce/get_nfce_message_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function get_nfce_message_route(app: FastifyTypedInstance) {
  app.get(
    '/nfce/:id/mensagens/:mensagem_id',
    {
      schema: {
        tags: ['NFC-e'],
        params: get_nfce_message_params_schema,
        response: {
          200: nfce_mensagem_response_schema,
          404: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const { id, mensagem_id } = request.params

      // Dependências
      const nfce_repository = new NfceRepository(db)
      const nfce_mensagem_repository = new NfceMensagemRepository(db)

      // Use case
      const get_nfce_message_use_case = new GetNfceMessageUseCase(
        nfce_repository,
        nfce_mensagem_repository
      )

      try {
        const mensagem = await get_nfce_message_use_case.execute(
          id,
          mensagem_id
        )

        return reply.status(200).send(mensagem)
      } catch (error) {
        if (
          error instanceof NfceNotFoundError ||
          error instanceof NfceMensagemNotFoundError
        )
          return reply.status(404).send({ message: error.message })
        throw error
      }
    }
  )
}
