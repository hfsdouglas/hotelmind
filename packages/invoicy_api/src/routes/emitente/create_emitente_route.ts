import { EmitenteConflictError } from '@/core/errors/emitente_errors'
import { EmitenteRepository } from '@/core/repositories'
import { CryptoService } from '@/core/services/crypto_service'
import { HashService } from '@/core/services/hash_service'
import { CreateEmitenteUseCase } from '@/core/usecases/emitente/create_emitente.usecase'
import { db } from '@/lib/prisma'
import {
  create_emitente_body_schema,
  create_emitente_response_schema,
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
          201: create_emitente_response_schema,
          409: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const {
        emitente_id,
        cnpj,
        razao_social,
        nome_fantasia,
        inscricao_estadual,
        crt,
        cep,
        logradouro,
        numero,
        complemento,
        bairro,
        cmun,
        cidade,
        estado,
        telefone,
        email,
        inscricao_municipal,
        reg_ap_trib_sn,
        reg_esp_trib,
        ambiente,
        certificado,
        certificado_password,
        csc_id,
        csc_token,
      } = request.body

      // Dependências
      const emitente_repository = new EmitenteRepository(db)
      const crypto_service = new CryptoService()
      const hash_service = new HashService()

      // Use case
      const create_emitente_use_case = new CreateEmitenteUseCase(
        emitente_repository,
        crypto_service,
        hash_service
      )

      try {
        const emitente = await create_emitente_use_case.execute({
          emitente_id,
          cnpj,
          razao_social,
          nome_fantasia,
          inscricao_estadual,
          crt,
          cep,
          logradouro,
          numero,
          complemento,
          bairro,
          cmun,
          cidade,
          estado,
          telefone,
          email,
          inscricao_municipal,
          reg_ap_trib_sn,
          reg_esp_trib,
          ambiente,
          certificado,
          certificado_password,
          csc_id,
          csc_token,
        })

        return reply.status(201).send(emitente)
      } catch (error) {
        if (error instanceof EmitenteConflictError)
          return reply.status(409).send({ message: error.message })
        throw error
      }
    }
  )
}
