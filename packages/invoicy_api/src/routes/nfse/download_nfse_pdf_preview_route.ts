import { NFSeError } from '@/app/errors/NFSeError'
import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import {
  NfseAlreadyAuthorizedError,
  NfseNotFoundError,
} from '@/core/errors/nfse_errors'
import { EmitenteRepository, NfseRepository } from '@/core/repositories'
import { DownloadNfsePdfPreviewUseCase } from '@/core/usecases/nfse/download_nfse_pdf_preview.usecase'
import { db } from '@/lib/prisma'
import {
  download_nfse_pdf_preview_params_schema,
  error_response_schema,
  pdf_response_schema,
} from '@/schemas/nfse/download_nfse_pdf_preview_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function download_nfse_pdf_preview_route(
  app: FastifyTypedInstance
) {
  app.get(
    '/nfse/:id/pdf/preview',
    {
      schema: {
        tags: ['NFS-e'],
        params: download_nfse_pdf_preview_params_schema,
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
      const nfse_repository = new NfseRepository(db)
      const emitente_repository = new EmitenteRepository(db)

      // Use case
      const download_nfse_pdf_preview_use_case =
        new DownloadNfsePdfPreviewUseCase(nfse_repository, emitente_repository)

      try {
        const preview = await download_nfse_pdf_preview_use_case.execute(id)

        return reply
          .status(200)
          .header('Content-Type', 'application/pdf')
          .header(
            'Content-Disposition',
            `inline; filename="nfse-${id}-preview.pdf"`
          )
          .send(preview)
      } catch (error) {
        if (
          error instanceof NfseNotFoundError ||
          error instanceof EmitenteNotFoundError
        )
          return reply.status(404).send({ message: error.message })
        if (error instanceof NfseAlreadyAuthorizedError)
          return reply.status(409).send({ message: error.message })
        if (error instanceof NFSeError)
          return reply.status(422).send({ message: error.message })
        throw error
      }
    }
  )
}
