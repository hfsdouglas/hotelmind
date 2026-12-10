import { z } from 'zod'
import { AddressValidationError } from '@/core/errors/address_errors'
import {
  CepInvalidError,
  CepNotFoundError,
  CepServiceUnavailableError,
} from '@/core/errors/cep_errors'
import { HospedeDocumentConflictError } from '@/core/errors/hospede_errors'
import {
  FnrhLinkInvalidoError,
  ReservaHospedeDuplicadoError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import {
  CepLookupRepository,
  HospedeEnderecoRepository,
  HospedeRepository,
  HotelAddressRepository,
  HotelRepository,
  HotelTemaRepository,
  PartnerAddressRepository,
  ReservaHospedeRepository,
  ReservaRepository,
} from '@/core/repositories'
import { CepFallbackService } from '@/core/services/cep_fallback_service'
import { FichaHospedeService } from '@/core/services/ficha_hospede_service'
import { LookupFnrhCepUseCase } from '@/core/usecases/ceps/lookup_fnrh_cep_use_case'
import { BuscarFnrhPublicaUseCase } from '@/core/usecases/reservas/buscar_fnrh_publica_use_case'
import { EnviarFnrhUseCase } from '@/core/usecases/reservas/enviar_fnrh_use_case'
import { SalvarFichaPublicaUseCase } from '@/core/usecases/reservas/salvar_ficha_publica_use_case'
import { db } from '@/lib/prisma'
import { hospede_to_response } from '@/routes/reservas/reserva_response'
import {
  cep_error_schema,
  cep_lookup_response_schema,
  lookup_public_cep_params_schema,
} from '@/schemas/ceps/lookup_cep_schema'
import {
  error_response_schema,
  fnrh_publica_view_schema,
  hospede_response_schema,
  save_ficha_body_schema,
  token_publico_hospede_params_schema,
  token_publico_params_schema,
} from '@/schemas/reservas/reservas_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function reservas_publicas_routes(app: FastifyTypedInstance) {
  const reservas_repo = new ReservaRepository(db)
  const reserva_hospedes_repo = new ReservaHospedeRepository(db)
  const hotels_repo = new HotelRepository(db)
  const temas_repo = new HotelTemaRepository(db)
  const hospede_endereco_repo = new HospedeEnderecoRepository(db)
  const cep_lookup_repo = new CepLookupRepository(
    new CepFallbackService([
      hospede_endereco_repo,
      new PartnerAddressRepository(db),
      new HotelAddressRepository(db),
    ])
  )
  const ficha_hospede_service = new FichaHospedeService(
    new HospedeRepository(db),
    hospede_endereco_repo
  )

  const buscar_fnrh_use_case = new BuscarFnrhPublicaUseCase(
    reservas_repo,
    hotels_repo,
    temas_repo
  )
  const salvar_ficha_publica_use_case = new SalvarFichaPublicaUseCase(
    reservas_repo,
    reserva_hospedes_repo,
    ficha_hospede_service
  )
  const enviar_fnrh_use_case = new EnviarFnrhUseCase(
    reservas_repo,
    reserva_hospedes_repo
  )
  const lookup_fnrh_cep_use_case = new LookupFnrhCepUseCase(
    reservas_repo,
    cep_lookup_repo
  )

  // 1. Visualizar formulário público da FNRH
  app.get(
    '/reservas/publico/:token',
    {
      config: {
        rateLimit: {
          max: 60,
          timeWindow: '1 minute',
        },
      },
      schema: {
        tags: ['Reservas Públicas - FNRH'],
        params: token_publico_params_schema,
        response: {
          200: fnrh_publica_view_schema,
          404: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const view = await buscar_fnrh_use_case.execute(request.params.token)
        return reply.status(200).send(view)
      } catch (err) {
        if (err instanceof FnrhLinkInvalidoError) {
          return reply.status(404).send({ message: err.message })
        }
        throw err
      }
    }
  )

  // 2. Salvar ficha de hóspede (sempre validada por completo; vira preenchida)
  app.put(
    '/reservas/publico/:token/hospedes/:posicao',
    {
      config: {
        rateLimit: {
          max: 30,
          timeWindow: '1 minute',
        },
      },
      schema: {
        tags: ['Reservas Públicas - FNRH'],
        params: token_publico_hospede_params_schema,
        body: save_ficha_body_schema,
        response: {
          200: hospede_response_schema,
          400: error_response_schema,
          409: error_response_schema,
          404: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const hospede = await salvar_ficha_publica_use_case.execute({
          token: request.params.token,
          posicao: request.params.posicao,
          dados: request.body,
        })
        return reply.status(200).send(hospede_to_response(hospede))
      } catch (err) {
        if (err instanceof FnrhLinkInvalidoError) {
          return reply.status(404).send({ message: err.message })
        }
        if (
          err instanceof ReservaValidationError ||
          err instanceof AddressValidationError
        ) {
          return reply.status(400).send({ message: err.message })
        }
        if (
          err instanceof ReservaHospedeDuplicadoError ||
          err instanceof HospedeDocumentConflictError
        ) {
          return reply.status(409).send({ message: err.message })
        }
        throw err
      }
    }
  )

  // 3. Enviar ao hotel (concluir todas as fichas)
  app.post(
    '/reservas/publico/:token/enviar',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 minute',
        },
      },
      schema: {
        tags: ['Reservas Públicas - FNRH'],
        params: token_publico_params_schema,
        response: {
          200: z.object({ fnrh_enviada_em: z.string() }),
          400: error_response_schema,
          404: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const resultado = await enviar_fnrh_use_case.execute(
          request.params.token
        )
        return reply.status(200).send(resultado)
      } catch (err) {
        if (err instanceof FnrhLinkInvalidoError) {
          return reply.status(404).send({ message: err.message })
        }
        if (err instanceof ReservaValidationError) {
          return reply.status(400).send({ message: err.message })
        }
        throw err
      }
    }
  )

  // 4. Consultar CEP no preenchimento público (token da FNRH, sem JWT)
  app.get(
    '/reservas/publico/:token/ceps/:cep',
    {
      config: {
        rateLimit: {
          max: 20,
          timeWindow: '1 minute',
        },
      },
      schema: {
        tags: ['Reservas Públicas - FNRH'],
        params: lookup_public_cep_params_schema,
        response: {
          200: cep_lookup_response_schema,
          400: cep_error_schema,
          404: cep_error_schema,
          503: cep_error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const result = await lookup_fnrh_cep_use_case.execute({
          token: request.params.token,
          cep: request.params.cep,
        })
        return reply.status(200).send(result)
      } catch (err) {
        if (
          err instanceof FnrhLinkInvalidoError ||
          err instanceof CepNotFoundError
        ) {
          return reply.status(404).send({ message: err.message })
        }
        if (err instanceof CepInvalidError) {
          return reply.status(400).send({ message: err.message })
        }
        if (err instanceof CepServiceUnavailableError) {
          return reply.status(503).send({ message: err.message })
        }
        throw err
      }
    }
  )
}
