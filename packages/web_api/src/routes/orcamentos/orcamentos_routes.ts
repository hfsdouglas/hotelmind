import { z } from 'zod'
import type { Orcamento } from '@/core/entities/orcamento'
import { CategoriaQuartoNotFoundError } from '@/core/errors/categoria_quarto_errors'
import {
  HospedeNotFoundError,
  HospedeValidationError,
} from '@/core/errors/hospede_errors'
import {
  LeadNotFoundError,
  LeadValidationError,
} from '@/core/errors/lead_errors'
import {
  OrcamentoConvertidoError,
  OrcamentoNaoConversivelError,
  OrcamentoNotFoundError,
  OrcamentoValidationError,
} from '@/core/errors/orcamento_errors'
import { CategoriaQuartoInativaError } from '@/core/errors/quarto_errors'
import { RegimeAlimentacaoNotFoundError } from '@/core/errors/regime_alimentacao_errors'
import {
  ReservaConflitoError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import { TarifarioSemCoberturaError } from '@/core/errors/tarifario_errors'
import {
  CategoriaQuartoRepository,
  GroupRepository,
  HospedeRepository,
  LeadRepository,
  OrcamentoRepository,
  ParceiroComercialRepository,
  QuartoRepository,
  RegimeAlimentacaoRepository,
  ReservaHospedeRepository,
  ReservaRepository,
  TarifarioRepository,
  UserRepository,
} from '@/core/repositories'
import { PostgresHotelConfiguracaoRepository } from '@/core/repositories/hotels/implementation/postgres_hotel_configuracao_repository'
import { DiscountAuthorizationService } from '@/core/services/discount_authorization_service'
import { ResolveDiscountPolicyUseCase } from '@/core/usecases/auth/resolve_discount_policy_use_case'
import { BuscarOrcamentoPublicoUseCase } from '@/core/usecases/orcamentos/buscar_orcamento_publico_use_case'
import { BuscarOrcamentoUseCase } from '@/core/usecases/orcamentos/buscar_orcamento_use_case'
import { ConverterOrcamentoEmReservaUseCase } from '@/core/usecases/orcamentos/converter_orcamento_em_reserva_use_case'
import { CriarOrcamentoUseCase } from '@/core/usecases/orcamentos/criar_orcamento_use_case'
import { EditarOrcamentoUseCase } from '@/core/usecases/orcamentos/editar_orcamento_use_case'
import { ExcluirOrcamentoUseCase } from '@/core/usecases/orcamentos/excluir_orcamento_use_case'
import { ListarOrcamentosUseCase } from '@/core/usecases/orcamentos/listar_orcamentos_use_case'
import { ConsultarDisponibilidadeUseCase } from '@/core/usecases/reservas/consultar_disponibilidade_use_case'
import { JwtTokenSigner } from '@/lib/jwt_token_signer'
import { db } from '@/lib/prisma'
import { reply_discount_error } from '@/routes/discount/discount_error_reply'
import { reserva_to_response } from '@/routes/reservas/reserva_response'
import { discount_error_response_schema } from '@/schemas/discount/discount_schema'
import {
  converter_orcamento_body_schema,
  create_orcamento_body_schema,
  error_response_schema,
  list_orcamentos_query_schema,
  list_orcamentos_response_schema,
  orcamento_conversao_conflito_response_schema,
  orcamento_params_schema,
  orcamento_publico_params_schema,
  orcamento_publico_response_schema,
  orcamento_response_schema,
  update_orcamento_body_schema,
} from '@/schemas/orcamentos/orcamentos_schema'
import { reserva_response_schema } from '@/schemas/reservas/reservas_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

function orcamento_to_response(o: Orcamento) {
  return {
    id: o.id,
    hotel_id: o.hotel_id,
    lead_id: o.lead_id,
    hospede_id: o.hospede_id,
    hospede: o.hospede,
    parceiro_id: o.parceiro_id ?? null,
    regime_alimentacao_id: o.regime_alimentacao_id,
    categoria_quarto_id: o.categoria_quarto_id,
    check_in: o.check_in,
    check_out: o.check_out,
    quantidade_adultos: o.quantidade_adultos,
    quantidade_criancas: o.quantidade_criancas,
    quantidade_pets: o.quantidade_pets,
    valor_total: o.valor_total,
    gross_total: o.gross_total,
    discount_type: o.discount_type,
    discount_value: o.discount_value,
    discount_total: o.discount_total,
    discount_authorized_by_id: o.discount_authorized_by_id,
    detalhamento_noites: o.detalhamento_noites.map(n => ({
      ...n,
      gross_value: n.gross_value ?? n.valor_diaria,
      discount_percentage: n.discount_percentage ?? 0,
      net_value: n.net_value ?? n.valor_diaria,
    })),
    token_publico: o.token_publico,
    status: o.status,
    observacoes: o.observacoes,
    cupom_desconto: o.cupom_desconto,
    reserva: o.reserva ?? null,
    lead: o.lead,
    parceiro: o.parceiro ?? null,
    regime_alimentacao: o.regime_alimentacao,
    categoria_quarto: o.categoria_quarto,
    criado_em: o.created_at.toISOString(),
    atualizado_em: o.updated_at.toISOString(),
  }
}

export async function orcamentos_routes(app: FastifyTypedInstance) {
  const orcamentos_repo = new OrcamentoRepository(db)
  const leads_repo = new LeadRepository(db)
  const regimes_repo = new RegimeAlimentacaoRepository(db)
  const categorias_repo = new CategoriaQuartoRepository(db)
  const tarifarios_repo = new TarifarioRepository(db)
  const parceiros_repo = new ParceiroComercialRepository(db)
  const hospedes_repo = new HospedeRepository(db)

  const discounts = {
    hotel_configuration_repo: new PostgresHotelConfiguracaoRepository(db),
    resolve_policy: new ResolveDiscountPolicyUseCase(
      new GroupRepository(db),
      new UserRepository(db)
    ),
    authorization_service: new DiscountAuthorizationService(
      new JwtTokenSigner(app.jwt)
    ),
  }

  const criar_use_case = new CriarOrcamentoUseCase(
    orcamentos_repo,
    leads_repo,
    regimes_repo,
    categorias_repo,
    tarifarios_repo,
    parceiros_repo,
    undefined,
    undefined,
    discounts,
    hospedes_repo
  )
  const buscar_use_case = new BuscarOrcamentoUseCase(orcamentos_repo)
  const buscar_publico_use_case = new BuscarOrcamentoPublicoUseCase(
    orcamentos_repo
  )
  const listar_use_case = new ListarOrcamentosUseCase(orcamentos_repo)
  const editar_use_case = new EditarOrcamentoUseCase(
    orcamentos_repo,
    regimes_repo,
    categorias_repo,
    tarifarios_repo,
    leads_repo,
    parceiros_repo,
    undefined,
    discounts,
    hospedes_repo
  )
  const excluir_use_case = new ExcluirOrcamentoUseCase(orcamentos_repo)

  const reservas_repo = new ReservaRepository(db)
  const reserva_hospedes_repo = new ReservaHospedeRepository(db)
  const quartos_repo = new QuartoRepository(db)
  const converter_use_case = new ConverterOrcamentoEmReservaUseCase(
    orcamentos_repo,
    reservas_repo,
    reserva_hospedes_repo,
    quartos_repo,
    regimes_repo,
    parceiros_repo,
    new ConsultarDisponibilidadeUseCase(
      reservas_repo,
      quartos_repo,
      tarifarios_repo
    ),
    () => new Date().toISOString().slice(0, 10),
    hospedes_repo
  )

  // ROTA PÚBLICA (Sem middleware de autenticação)
  app.get(
    '/orcamentos/publico/:token',
    {
      schema: {
        tags: ['Orçamentos Públicos'],
        params: orcamento_publico_params_schema,
        response: {
          200: orcamento_publico_response_schema,
          404: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const result = await buscar_publico_use_case.execute(
          request.params.token
        )
        return reply.status(200).send(result)
      } catch (error) {
        if (error instanceof OrcamentoNotFoundError) {
          return reply.status(404).send({ message: error.message })
        }
        throw error
      }
    }
  )

  // ROTAS ADMINISTRATIVAS (Autenticadas)
  app.get(
    '/orcamentos',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Orçamentos'],
        querystring: list_orcamentos_query_schema,
        response: {
          200: list_orcamentos_response_schema,
          401: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const result = await listar_use_case.execute({
        hotel_id: request.user.hotelId,
        ...request.query,
      })

      return reply.status(200).send({
        data: result.data.map(orcamento_to_response),
        meta: result.meta,
      })
    }
  )

  app.post(
    '/orcamentos',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Orçamentos'],
        body: create_orcamento_body_schema,
        response: {
          201: orcamento_response_schema,
          400: error_response_schema,
          401: error_response_schema,
          403: discount_error_response_schema,
          404: error_response_schema,
          422: discount_error_response_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const orcamento = await criar_use_case.execute({
          hotel_id: request.user.hotelId,
          user_id: request.user.userId,
          ...request.body,
        })

        return reply.status(201).send(orcamento_to_response(orcamento))
      } catch (error) {
        const discount_reply = reply_discount_error(error, reply)
        if (discount_reply) return discount_reply
        if (
          error instanceof OrcamentoValidationError ||
          error instanceof LeadValidationError ||
          error instanceof TarifarioSemCoberturaError
        ) {
          return reply.status(400).send({ message: error.message })
        }
        if (
          error instanceof LeadNotFoundError ||
          error instanceof HospedeNotFoundError ||
          error instanceof RegimeAlimentacaoNotFoundError ||
          error instanceof CategoriaQuartoNotFoundError
        ) {
          return reply.status(404).send({ message: error.message })
        }
        if (error instanceof CategoriaQuartoInativaError) {
          return reply.status(400).send({ message: error.message })
        }
        throw error
      }
    }
  )

  app.get(
    '/orcamentos/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Orçamentos'],
        params: orcamento_params_schema,
        response: {
          200: orcamento_response_schema,
          401: error_response_schema,
          404: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const orcamento = await buscar_use_case.execute({
          id: request.params.id,
          hotel_id: request.user.hotelId,
        })
        return reply.status(200).send(orcamento_to_response(orcamento))
      } catch (error) {
        if (error instanceof OrcamentoNotFoundError) {
          return reply.status(404).send({ message: error.message })
        }
        throw error
      }
    }
  )

  app.put(
    '/orcamentos/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Orçamentos'],
        params: orcamento_params_schema,
        body: update_orcamento_body_schema,
        response: {
          200: orcamento_response_schema,
          400: error_response_schema,
          401: error_response_schema,
          403: discount_error_response_schema,
          404: error_response_schema,
          409: error_response_schema,
          422: discount_error_response_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const updated = await editar_use_case.execute({
          id: request.params.id,
          hotel_id: request.user.hotelId,
          user_id: request.user.userId,
          ...request.body,
        })
        return reply.status(200).send(orcamento_to_response(updated))
      } catch (error) {
        const discount_reply = reply_discount_error(error, reply)
        if (discount_reply) return discount_reply
        if (
          error instanceof OrcamentoValidationError ||
          error instanceof TarifarioSemCoberturaError ||
          error instanceof CategoriaQuartoInativaError
        ) {
          return reply.status(400).send({ message: error.message })
        }
        if (
          error instanceof OrcamentoNotFoundError ||
          error instanceof HospedeNotFoundError ||
          error instanceof RegimeAlimentacaoNotFoundError ||
          error instanceof CategoriaQuartoNotFoundError
        ) {
          return reply.status(404).send({ message: error.message })
        }
        if (error instanceof OrcamentoConvertidoError) {
          return reply.status(409).send({ message: error.message })
        }
        throw error
      }
    }
  )

  app.delete(
    '/orcamentos/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Orçamentos'],
        params: orcamento_params_schema,
        response: {
          204: z.null(),
          401: error_response_schema,
          404: error_response_schema,
          409: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        await excluir_use_case.execute({
          id: request.params.id,
          hotel_id: request.user.hotelId,
        })
        return reply.status(204).send(null)
      } catch (error) {
        if (error instanceof OrcamentoNotFoundError) {
          return reply.status(404).send({ message: error.message })
        }
        if (error instanceof OrcamentoConvertidoError) {
          return reply.status(409).send({ message: error.message })
        }
        throw error
      }
    }
  )

  app.post(
    '/orcamentos/:id/converter',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Orçamentos'],
        params: orcamento_params_schema,
        body: converter_orcamento_body_schema,
        response: {
          201: reserva_response_schema,
          400: error_response_schema,
          401: error_response_schema,
          404: error_response_schema,
          409: orcamento_conversao_conflito_response_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const reserva = await converter_use_case.execute({
          id: request.params.id,
          hotel_id: request.user.hotelId,
          user_id: request.user.userId,
          quarto_id: request.body.quarto_id,
        })
        return reply.status(201).send(reserva_to_response(reserva))
      } catch (error) {
        if (error instanceof ReservaConflitoError) {
          return reply.status(409).send({
            message: error.message,
            alternativas: error.alternativas,
          })
        }
        if (error instanceof OrcamentoNaoConversivelError) {
          return reply.status(409).send({ message: error.message })
        }
        if (
          error instanceof OrcamentoValidationError ||
          error instanceof ReservaValidationError ||
          error instanceof HospedeValidationError
        ) {
          return reply.status(400).send({ message: error.message })
        }
        if (
          error instanceof OrcamentoNotFoundError ||
          error instanceof HospedeNotFoundError
        ) {
          return reply.status(404).send({ message: error.message })
        }
        throw error
      }
    }
  )
}
