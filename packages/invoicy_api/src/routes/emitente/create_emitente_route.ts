import { EmitenteConflictError } from '@/core/errors/emitente_errors'
import { EmitenteRepository } from '@/core/repositories'
import { CryptoService } from '@/core/services/crypto_service'
import { CreateEmitenteUseCase } from '@/core/usecases/emitente/create_emitente.usecase'
import { db } from '@/lib/prisma'
import {
  create_emitente_body_schema,
  emitente_response_schema,
  error_response_schema,
} from '@/schemas/emitente/create_emitente_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function create_emitente_route(app: FastifyTypedInstance) {
  app.post(
    '/emitente',
    {
      schema: {
        tags: ['Emitente'],
        body: create_emitente_body_schema,
        response: {
          201: emitente_response_schema,
          409: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const emitente_repository = new EmitenteRepository(db)
      const crypto_service = new CryptoService()

      const create_emitente_use_case = new CreateEmitenteUseCase(
        emitente_repository,
        crypto_service
      )

      try {
        const emitente = await create_emitente_use_case.execute(request.body)

        return reply.status(201).send(emitente)
      } catch (error) {
        if (error instanceof EmitenteConflictError)
          return reply.status(409).send({ message: error.message })
        throw error
      }
    }
  )
}
