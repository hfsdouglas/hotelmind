import { NfceRepository } from '@/core/repositories'
import { CreateNfceUseCase } from '@/core/usecases/nfce/create_nfce.usecase'
import { db } from '@/lib/prisma'
import {
  create_nfce_body_schema,
  nfce_response_schema,
} from '@/schemas/nfce/create_nfce_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function create_nfce_route(app: FastifyTypedInstance) {
  app.post(
    '/nfce',
    {
      schema: {
        tags: ['NFC-e'],
        body: create_nfce_body_schema,
        response: {
          201: nfce_response_schema,
        },
      },
    },
    async (request, reply) => {
      const {
        emitente_id,
        ambiente,
        serie,
        numero,
        data_emissao,
        indicador_presenca,
        destinatario,
        transporte,
        intermediacao,
        pagamentos,
        informacoes_complementares,
      } = request.body

      // Dependências
      const nfce_repository = new NfceRepository(db)

      // Use case
      const create_nfce_use_case = new CreateNfceUseCase(nfce_repository)

      const nfce = await create_nfce_use_case.execute({
        emitente_id,
        ambiente,
        serie,
        numero,
        data_emissao,
        indicador_presenca,
        destinatario,
        transporte,
        intermediacao,
        pagamentos,
        informacoes_complementares,
      })

      return reply.status(201).send(nfce)
    }
  )
}
