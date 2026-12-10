import {
  CepInvalidError,
  CepNotFoundError,
  CepServiceUnavailableError,
} from '@/core/errors/cep_errors'
import {
  CepLookupRepository,
  HospedeEnderecoRepository,
  HotelAddressRepository,
  PartnerAddressRepository,
} from '@/core/repositories'
import { CepFallbackService } from '@/core/services/cep_fallback_service'
import { LookupCepUseCase } from '@/core/usecases/ceps/lookup_cep_use_case'
import { db } from '@/lib/prisma'
import {
  cep_error_schema,
  cep_lookup_response_schema,
  lookup_cep_params_schema,
} from '@/schemas/ceps/lookup_cep_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function ceps_routes(app: FastifyTypedInstance) {
  const cep_lookup_repository = new CepLookupRepository(
    new CepFallbackService([
      new HospedeEnderecoRepository(db),
      new PartnerAddressRepository(db),
      new HotelAddressRepository(db),
    ])
  )
  const lookup_cep_use_case = new LookupCepUseCase(cep_lookup_repository)

  app.get(
    '/ceps/:cep',
    {
      onRequest: [app.authenticate],
      config: {
        rateLimit: {
          max: 60,
          timeWindow: '1 minute',
        },
      },
      schema: {
        tags: ['CEPs'],
        params: lookup_cep_params_schema,
        response: {
          200: cep_lookup_response_schema,
          400: cep_error_schema,
          401: cep_error_schema,
          404: cep_error_schema,
          503: cep_error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const result = await lookup_cep_use_case.execute(request.params.cep)
        return reply.status(200).send(result)
      } catch (err) {
        if (err instanceof CepInvalidError) {
          return reply.status(400).send({ message: err.message })
        }
        if (err instanceof CepNotFoundError) {
          return reply.status(404).send({ message: err.message })
        }
        if (err instanceof CepServiceUnavailableError) {
          return reply.status(503).send({ message: err.message })
        }
        throw err
      }
    }
  )
}
