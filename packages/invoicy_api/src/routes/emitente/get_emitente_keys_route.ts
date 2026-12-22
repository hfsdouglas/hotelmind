import { EmitenteUnauthorizedError } from '@/core/errors/emitente_errors'
import { EmitenteRepository } from '@/core/repositories'
import { CryptoService } from '@/core/services/crypto_service'
import { HashService } from '@/core/services/hash_service'
import { GetEmitenteKeysUseCase } from '@/core/usecases/emitente/get_emitente_keys.usecase'
import { db } from '@/lib/prisma'
import {
  emitente_keys_response_schema,
  error_response_schema,
  get_emitente_keys_body_schema,
} from '@/schemas/emitente/get_emitente_keys_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function get_emitente_keys_route(app: FastifyTypedInstance) {
  app.post(
    '/emitente/chaves',
    {
      // Limite curto: a senha do certificado não pode ser adivinhada.
      config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
      schema: {
        tags: ['Emitente'],
        body: get_emitente_keys_body_schema,
        response: {
          200: emitente_keys_response_schema,
          401: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const { emitente_id, certificado_password } = request.body

      // Dependências
      const emitente_repository = new EmitenteRepository(db)
      const crypto_service = new CryptoService()
      const hash_service = new HashService()

      // Use case
      const get_emitente_keys_use_case = new GetEmitenteKeysUseCase(
        emitente_repository,
        crypto_service,
        hash_service
      )

      try {
        const chaves = await get_emitente_keys_use_case.execute({
          emitente_id,
          certificado_password,
        })

        return reply.status(200).send(chaves)
      } catch (error) {
        if (error instanceof EmitenteUnauthorizedError)
          return reply.status(401).send({ message: error.message })
        throw error
      }
    }
  )
}
