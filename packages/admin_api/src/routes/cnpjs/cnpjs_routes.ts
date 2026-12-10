import {
  CnpjInvalidError,
  CnpjNotFoundError,
  CnpjServiceUnavailableError,
} from '@/core/errors/cnpj_errors'
import { CnpjLookupRepository } from '@/core/repositories'
import { LookupCnpjUseCase } from '@/core/usecases/cnpjs/lookup_cnpj_use_case'
import {
  cnpj_error_schema,
  cnpj_lookup_response_schema,
  lookup_cnpj_params_schema,
} from '@/schemas/cnpjs/lookup_cnpj_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

/** Public Receita data: reads and writes no hotel data, accepts no hotel_id. */
export async function admin_cnpjs_routes(app: FastifyTypedInstance) {
  const lookup_cnpj_use_case = new LookupCnpjUseCase(new CnpjLookupRepository())

  app.get(
    '/cnpjs/:cnpj',
    {
      onRequest: [app.authenticateAdmin],
      config: {
        rateLimit: {
          max: 30,
          timeWindow: '1 minute',
        },
      },
      schema: {
        tags: ['Admin - CNPJs'],
        summary: 'Consultar CNPJ',
        params: lookup_cnpj_params_schema,
        response: {
          200: cnpj_lookup_response_schema,
          400: cnpj_error_schema,
          401: cnpj_error_schema,
          404: cnpj_error_schema,
          429: cnpj_error_schema,
          503: cnpj_error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const result = await lookup_cnpj_use_case.execute(request.params.cnpj)
        return reply.status(200).send(result)
      } catch (err) {
        if (err instanceof CnpjInvalidError) {
          return reply.status(400).send({ message: err.message })
        }
        if (err instanceof CnpjNotFoundError) {
          return reply.status(404).send({ message: err.message })
        }
        if (err instanceof CnpjServiceUnavailableError) {
          console.error('CNPJ lookup failed:', err.cause)
          return reply.status(503).send({ message: err.message })
        }
        throw err
      }
    }
  )
}
