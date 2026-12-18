import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import {
  NfceNotAuthorizedError,
  NfceNotFoundError,
} from '@/core/errors/nfce_errors'
import { EmitenteRepository, NfceRepository } from '@/core/repositories'
import { CertificadoService } from '@/core/services/certificado_service'
import { CryptoService } from '@/core/services/crypto_service'
import { QrCodeService } from '@/core/services/qrcode_service'
import { GenerateNfcePdfUseCase } from '@/core/usecases/nfce/generate_nfce_pdf.usecase'
import { db } from '@/lib/prisma'
import {
  error_response_schema,
  generate_nfce_pdf_params_schema,
  pdf_response_schema,
} from '@/schemas/nfce/generate_nfce_pdf_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function generate_nfce_pdf_route(app: FastifyTypedInstance) {
  app.get(
    '/nfce/:id/pdf',
    {
      schema: {
        tags: ['NFC-e'],
        params: generate_nfce_pdf_params_schema,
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
      const nfce_repository = new NfceRepository(db)
      const emitente_repository = new EmitenteRepository(db)
      const crypto_service = new CryptoService()
      const certificado_service = new CertificadoService()
      const qrcode_service = new QrCodeService()

      // Use case
      const generate_nfce_pdf_use_case = new GenerateNfcePdfUseCase(
        nfce_repository,
        emitente_repository,
        crypto_service,
        certificado_service,
        qrcode_service
      )

      try {
        const pdf = await generate_nfce_pdf_use_case.execute(id)

        return reply
          .status(200)
          .header('Content-Type', 'application/pdf')
          .header('Content-Disposition', `inline; filename="nfce-${id}.pdf"`)
          .send(pdf)
      } catch (error) {
        if (
          error instanceof NfceNotFoundError ||
          error instanceof EmitenteNotFoundError
        )
          return reply.status(404).send({ message: error.message })
        if (error instanceof NfceNotAuthorizedError)
          return reply.status(409).send({ message: error.message })
        throw error
      }
    }
  )
}
