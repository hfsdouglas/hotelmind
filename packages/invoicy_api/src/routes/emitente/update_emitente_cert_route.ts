import { CertificadoInvalidoError } from '@/core/errors/certificado_errors'
import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import { EmitenteRepository } from '@/core/repositories'
import { CertificadoService } from '@/core/services/certificado_service'
import { CryptoService } from '@/core/services/crypto_service'
import { UpdateEmitenteCertUseCase } from '@/core/usecases/emitente/update_emitente_cert.usecase'
import { db } from '@/lib/prisma'
import {
  emitente_response_schema,
  error_response_schema,
  update_emitente_cert_body_schema,
} from '@/schemas/emitente/update_emitente_cert_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function update_emitente_cert_route(app: FastifyTypedInstance) {
  app.put(
    '/emitente/certificado',
    {
      schema: {
        tags: ['Emitente'],
        body: update_emitente_cert_body_schema,
        response: {
          200: emitente_response_schema,
          404: error_response_schema,
          422: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const { certificado, certificado_password } = request.body
      // O emitente vem das chaves, nunca do corpo da requisição.
      const emitente_id = request.emitente_id

      // Dependências
      const emitente_repository = new EmitenteRepository(db)
      const crypto_service = new CryptoService()
      const certificado_service = new CertificadoService()

      // Use case
      const update_emitente_cert_use_case = new UpdateEmitenteCertUseCase(
        emitente_repository,
        crypto_service,
        certificado_service
      )

      try {
        const emitente = await update_emitente_cert_use_case.execute({
          emitente_id,
          certificado,
          certificado_password,
        })

        return reply.status(200).send(emitente)
      } catch (error) {
        if (error instanceof EmitenteNotFoundError)
          return reply.status(404).send({ message: error.message })
        if (error instanceof CertificadoInvalidoError)
          return reply.status(422).send({ message: error.message })
        throw error
      }
    }
  )
}
