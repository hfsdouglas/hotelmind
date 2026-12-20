import type { Prisma } from 'invoicy-prisma-client'
import type { AmbienteType } from '@/core/entities/emitente'
import type {
  NfseRepository,
  NfseRequest,
} from '@/core/repositories/nfse/nfse.repository'
import { to_nfse_response } from '@/core/utils/nfse_response'
import { to_json } from '@/core/utils/prisma'
import type { DB } from '@/lib/prisma'

export class PostgresNfseRepository implements NfseRepository {
  constructor(private readonly db: DB) {}

  async find_by_id(id: string, emitente_id?: string) {
    const response = await this.db.nfse.findUnique({
      where: { id, emitente_id },
    })

    if (!response) {
      return null
    }

    return to_nfse_response(response)
  }

  async find_by_dps(
    emitente_id: string,
    tp_amb: AmbienteType,
    serie: number,
    n_dps: number
  ) {
    const response = await this.db.nfse.findUnique({
      where: {
        emitente_id_tp_amb_serie_n_dps: { emitente_id, tp_amb, serie, n_dps },
      },
    })

    if (!response) {
      return null
    }

    return to_nfse_response(response)
  }

  async create(data: NfseRequest) {
    const response = await this.db.nfse.create({
      data: {
        ...data,
        toma: to_json(data.toma),
        interm: to_json(data.interm),
        trib_fed: to_json(data.trib_fed),
        tot_trib: data.tot_trib as Prisma.InputJsonValue,
        ibscbs: to_json(data.ibscbs),
      },
    })

    return to_nfse_response(response)
  }

  async update(
    id: string,
    emitente_id: string,
    data: Partial<Omit<NfseRequest, 'emitente_id'>>
  ) {
    const response = await this.db.nfse.update({
      where: { id, emitente_id },
      data: {
        ...data,
        toma: to_json(data.toma),
        interm: to_json(data.interm),
        trib_fed: to_json(data.trib_fed),
        tot_trib: data.tot_trib as Prisma.InputJsonValue | undefined,
        ibscbs: to_json(data.ibscbs),
      },
    })

    return to_nfse_response(response)
  }
}
