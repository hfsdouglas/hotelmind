// Broker
import { publish_nfse_created } from '@/broker/messages/nfse/nfse_created'

// Errors
import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import {
  NfseConflictError,
  NfseNotEditableError,
  NfseNotFoundError,
} from '@/core/errors/nfse_errors'

// Repositories
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'
import type {
  NfseRepository,
  NfseRequest,
} from '@/core/repositories/nfse/nfse.repository'

// Ambiente e série ficam como foram criados; o retorno da Sefin não vem do cliente.
type UpdateNfseBody = Partial<
  Omit<
    NfseRequest,
    | 'tp_amb'
    | 'serie'
    | 'status'
    | 'dh_emi'
    | 'chave_acesso'
    | 'n_nfse'
    | 'dh_proc'
    | 'v_issqn'
    | 'v_liq'
    | 'xml'
  >
> & { emitente_id: string }

// `pendente` entra para a nota sem resultado da Sefin (ex.: duplicidade de DPS).
const status_editaveis = ['salva', 'pendente', 'rejeitada']

export class UpdateNfseUseCase {
  constructor(
    private readonly nfse_repository: NfseRepository,
    private readonly emitente_repository: EmitenteRepository
  ) {}

  async execute(id: string, body: UpdateNfseBody) {
    const { emitente_id, ...data } = body

    const nfse = await this.nfse_repository.find_by_id(id, emitente_id)

    if (!nfse) {
      throw new NfseNotFoundError()
    }

    // Nota já gerada pela Sefin não pode mais ser alterada.
    if (!status_editaveis.includes(nfse.status)) {
      throw new NfseNotEditableError(nfse.status)
    }

    const emitente =
      await this.emitente_repository.find_by_emitente_id(emitente_id)

    if (!emitente) {
      throw new EmitenteNotFoundError()
    }

    if (data.n_dps !== undefined && data.n_dps !== nfse.n_dps) {
      const nfse_existente = await this.nfse_repository.find_by_dps(
        emitente_id,
        nfse.tp_amb,
        nfse.serie,
        data.n_dps
      )

      if (nfse_existente) {
        throw new NfseConflictError(nfse.serie, data.n_dps)
      }
    }

    // A Sefin rejeita data de emissão atrasada, então a nota ganha a data do reenvio.
    const nfse_atualizada = await this.nfse_repository.update(id, emitente_id, {
      ...data,
      dh_emi: new Date(),
      status: 'salva',
    })

    // A nota volta para a fila de emissão.
    await publish_nfse_created(nfse_atualizada)

    return nfse_atualizada
  }
}
