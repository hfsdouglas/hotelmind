import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import {
  NfseConflictError,
  NfseNotEditableError,
  NfseNotFoundError,
} from '@/core/errors/nfse_errors'
import { EmitenteRepository, NfseRepository } from '@/core/repositories'
import { UpdateNfseUseCase } from '@/core/usecases/nfse/update_nfse.usecase'
import { db } from '@/lib/prisma'
import {
  error_response_schema,
  nfse_response_schema,
  update_nfse_body_schema,
  update_nfse_params_schema,
} from '@/schemas/nfse/update_nfse_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function update_nfse_route(app: FastifyTypedInstance) {
  app.put(
    '/nfse/:id',
    {
      schema: {
        tags: ['NFS-e'],
        params: update_nfse_params_schema,
        body: update_nfse_body_schema,
        response: {
          200: nfse_response_schema,
          404: error_response_schema,
          409: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params
      const {
        emitente_id,
        n_dps,
        d_compet,
        c_loc_prestacao,
        c_trib_nac,
        c_trib_mun,
        c_nbs,
        x_desc_serv,
        x_inf_comp,
        v_serv,
        v_desc_incond,
        v_desc_cond,
        trib_issqn,
        tp_ret_issqn,
        p_aliq,
        toma,
        interm,
        trib_fed,
        tot_trib,
        ibscbs,
      } = request.body

      // Dependências
      const nfse_repository = new NfseRepository(db)
      const emitente_repository = new EmitenteRepository(db)

      // Use case
      const update_nfse_use_case = new UpdateNfseUseCase(
        nfse_repository,
        emitente_repository
      )

      try {
        const nfse = await update_nfse_use_case.execute(id, {
          emitente_id,
          n_dps,
          d_compet,
          c_loc_prestacao,
          c_trib_nac,
          c_trib_mun,
          c_nbs,
          x_desc_serv,
          x_inf_comp,
          v_serv,
          v_desc_incond,
          v_desc_cond,
          trib_issqn,
          tp_ret_issqn,
          p_aliq,
          toma,
          interm,
          trib_fed,
          tot_trib,
          ibscbs,
        })

        return reply.status(200).send(nfse)
      } catch (error) {
        if (
          error instanceof NfseNotFoundError ||
          error instanceof EmitenteNotFoundError
        )
          return reply.status(404).send({ message: error.message })
        if (
          error instanceof NfseNotEditableError ||
          error instanceof NfseConflictError
        )
          return reply.status(409).send({ message: error.message })
        throw error
      }
    }
  )
}
