import {
  NfseNotAuthorizedError,
  NfseNotFoundError,
  NfseXmlNotFoundError,
} from '@/core/errors/nfse_errors'
import { NfseRepository } from '@/core/repositories'
import { QrCodeService } from '@/core/services/qrcode_service'
import { GenerateNfsePdfUseCase } from '@/core/usecases/nfse/generate_nfse_pdf.usecase'
import { db } from '@/lib/prisma'
import {
  error_response_schema,
  generate_nfse_pdf_params_schema,
  pdf_response_schema,
} from '@/schemas/nfse/generate_nfse_pdf_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function generate_nfse_pdf_route(app: FastifyTypedInstance) {
  app.get(
    '/nfse/:id/pdf',
    {
      schema: {
        tags: ['NFS-e'],
        params: generate_nfse_pdf_params_schema,
        response: {
          200: pdf_response_schema,
          404: error_response_schema,
          409: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params

      // Dependências
      const nfse_repository = new NfseRepository(db)
      const qrcode_service = new QrCodeService()

      // Use case
      const generate_nfse_pdf_use_case = new GenerateNfsePdfUseCase(
        nfse_repository,
        qrcode_service
      )

      try {
        const pdf = await generate_nfse_pdf_use_case.execute(id)

        return reply
          .status(200)
          .header('Content-Type', 'application/pdf')
          .header('Content-Disposition', `inline; filename="nfse-${id}.pdf"`)
          .send(pdf)
      } catch (error) {
        if (error instanceof NfseNotFoundError)
          return reply.status(404).send({ message: error.message })
        if (
          error instanceof NfseNotAuthorizedError ||
          error instanceof NfseXmlNotFoundError
        )
          return reply.status(409).send({ message: error.message })
        throw error
      }
    }
  )
}
