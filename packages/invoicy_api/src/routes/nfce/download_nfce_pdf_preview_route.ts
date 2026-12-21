import { NFCeError } from '@/app/errors/NFCeError'
import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import {
  NfceAlreadyAuthorizedError,
  NfceNotFoundError,
} from '@/core/errors/nfce_errors'
import { EmitenteRepository, NfceRepository } from '@/core/repositories'
import { QrCodeService } from '@/core/services/qrcode_service'
import { DownloadNfcePdfPreviewUseCase } from '@/core/usecases/nfce/download_nfce_pdf_preview.usecase'
import { db } from '@/lib/prisma'
import {
  download_nfce_pdf_preview_params_schema,
  error_response_schema,
  pdf_response_schema,
} from '@/schemas/nfce/download_nfce_pdf_preview_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function download_nfce_pdf_preview_route(
  app: FastifyTypedInstance
) {
  app.get(
    '/nfce/:id/pdf/preview',
    {
      schema: {
        tags: ['NFC-e'],
        params: download_nfce_pdf_preview_params_schema,
        response: {
          200: pdf_response_schema,
          404: error_response_schema,
          409: error_response_schema,
          422: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params

      // Dependências
      const nfce_repository = new NfceRepository(db)
      const emitente_repository = new EmitenteRepository(db)
      const qrcode_service = new QrCodeService()

      // Use case
      const download_nfce_pdf_preview_use_case =
        new DownloadNfcePdfPreviewUseCase(
          nfce_repository,
          emitente_repository,
          qrcode_service
        )

      try {
        const preview = await download_nfce_pdf_preview_use_case.execute(id)

        return reply
          .status(200)
          .header('Content-Type', 'application/pdf')
          .header(
            'Content-Disposition',
            `inline; filename="nfce-${id}-preview.pdf"`
          )
          .send(preview)
      } catch (error) {
        if (
          error instanceof NfceNotFoundError ||
          error instanceof EmitenteNotFoundError
        )
          return reply.status(404).send({ message: error.message })
        if (error instanceof NfceAlreadyAuthorizedError)
          return reply.status(409).send({ message: error.message })
        if (error instanceof NFCeError)
          return reply.status(422).send({ message: error.message })
        throw error
      }
    }
  )
}
