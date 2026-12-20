import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import { NfseConflictError } from '@/core/errors/nfse_errors'
import { EmitenteRepository, NfseRepository } from '@/core/repositories'
import { CreateNfseUseCase } from '@/core/usecases/nfse/create_nfse.usecase'
import { db } from '@/lib/prisma'
import {
  create_nfse_body_schema,
  error_response_schema,
  nfse_response_schema,
} from '@/schemas/nfse/create_nfse_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function create_nfse_route(app: FastifyTypedInstance) {
  app.post(
    '/nfse',
    {
      schema: {
        tags: ['NFS-e'],
        body: create_nfse_body_schema,
        response: {
          201: nfse_response_schema,
          404: error_response_schema,
          409: error_response_schema,
        },
      },
    },
    async (request, reply) => {
      const {
        emitente_id,
        tp_amb,
        serie,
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
      const create_nfse_use_case = new CreateNfseUseCase(
        nfse_repository,
        emitente_repository
      )

      try {
        const nfse = await create_nfse_use_case.execute({
          emitente_id,
          tp_amb,
          serie,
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

        return reply.status(201).send(nfse)
      } catch (error) {
        if (error instanceof EmitenteNotFoundError)
          return reply.status(404).send({ message: error.message })
        if (error instanceof NfseConflictError)
          return reply.status(409).send({ message: error.message })
        throw error
      }
    }
  )
}
