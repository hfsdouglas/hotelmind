import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import {
  NfceNotEditableError,
  NfceNotFoundError,
} from '@/core/errors/nfce_errors'
import { EmitenteRepository, NfceRepository } from '@/core/repositories'
import { UpdateNfceUseCase } from '@/core/usecases/nfce/update_nfce.usecase'
import { db } from '@/lib/prisma'
import {
  error_response_schema,
  nfce_response_schema,
  update_nfce_body_schema,
  update_nfce_params_schema,
} from '@/schemas/nfce/update_nfce_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function update_nfce_route(app: FastifyTypedInstance) {
  app.put(
    '/nfce/:id',
    {
      schema: {
        tags: ['NFC-e'],
        params: update_nfce_params_schema,
        body: update_nfce_body_schema,
        response: {
          200: nfce_response_schema,
          404: error_response_schema,
          409: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params
      const {
        emitente_id,
        numero,
        indicador_presenca,
        destinatario,
        transporte,
        intermediacao,
        pagamentos,
        informacoes_complementares,
      } = request.body

      // Dependências
      const nfce_repository = new NfceRepository(db)
      const emitente_repository = new EmitenteRepository(db)

      // Use case
      const update_nfce_use_case = new UpdateNfceUseCase(
        nfce_repository,
        emitente_repository
      )

      try {
        const nfce = await update_nfce_use_case.execute(id, {
          emitente_id,
          numero,
          indicador_presenca,
          destinatario,
          transporte,
          intermediacao,
          pagamentos,
          informacoes_complementares,
        })

        return reply.status(200).send(nfce)
      } catch (error) {
        if (
          error instanceof NfceNotFoundError ||
          error instanceof EmitenteNotFoundError
        )
          return reply.status(404).send({ message: error.message })
        if (error instanceof NfceNotEditableError)
          return reply.status(409).send({ message: error.message })
        throw error
      }
    }
  )
}
