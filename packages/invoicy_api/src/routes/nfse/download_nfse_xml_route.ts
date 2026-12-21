import {
  NfseNotAuthorizedError,
  NfseNotFoundError,
  NfseXmlNotFoundError,
} from '@/core/errors/nfse_errors'
import { NfseRepository } from '@/core/repositories'
import { DownloadNfseXmlUseCase } from '@/core/usecases/nfse/download_nfse_xml.usecase'
import { db } from '@/lib/prisma'
import {
  download_nfse_xml_params_schema,
  error_response_schema,
  xml_response_schema,
} from '@/schemas/nfse/download_nfse_xml_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function download_nfse_xml_route(app: FastifyTypedInstance) {
  app.get(
    '/nfse/:id/xml',
    {
      schema: {
        tags: ['NFS-e'],
        params: download_nfse_xml_params_schema,
        response: {
          200: xml_response_schema,
          404: error_response_schema,
          409: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params

      // Dependências
      const nfse_repository = new NfseRepository(db)

      // Use case
      const download_nfse_xml_use_case = new DownloadNfseXmlUseCase(
        nfse_repository
      )

      try {
        const xml = await download_nfse_xml_use_case.execute(id)

        return reply
          .status(200)
          .header('Content-Type', 'file/xml')
          .header(
            'Content-Disposition',
            `attachment; filename="nfse-${id}.xml"`
          )
          .send(xml)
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
