import {
  NfceNotAuthorizedError,
  NfceNotFoundError,
  NfceXmlNotFoundError,
} from '@/core/errors/nfce_errors'
import { NfceMensagemRepository, NfceRepository } from '@/core/repositories'
import { DownloadNfceXmlUseCase } from '@/core/usecases/nfce/download_nfce_xml.usecase'
import { db } from '@/lib/prisma'
import {
  download_nfce_xml_params_schema,
  error_response_schema,
  xml_response_schema,
} from '@/schemas/nfce/download_nfce_xml_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function download_nfce_xml_route(app: FastifyTypedInstance) {
  app.get(
    '/nfce/:id/xml',
    {
      schema: {
        tags: ['NFC-e'],
        params: download_nfce_xml_params_schema,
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
      const nfce_repository = new NfceRepository(db)
      const nfce_mensagem_repository = new NfceMensagemRepository(db)

      // Use case
      const download_nfce_xml_use_case = new DownloadNfceXmlUseCase(
        nfce_repository,
        nfce_mensagem_repository
      )

      try {
        const xml = await download_nfce_xml_use_case.execute(id)

        return reply
          .status(200)
          .header('Content-Type', 'file/xml')
          .header(
            'Content-Disposition',
            `attachment; filename="nfce-${id}.xml"`
          )
          .send(xml)
      } catch (error) {
        if (error instanceof NfceNotFoundError)
          return reply.status(404).send({ message: error.message })
        if (
          error instanceof NfceNotAuthorizedError ||
          error instanceof NfceXmlNotFoundError
        )
          return reply.status(409).send({ message: error.message })
        throw error
      }
    }
  )
}
