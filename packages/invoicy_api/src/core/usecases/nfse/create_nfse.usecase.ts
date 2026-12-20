// Broker
import { publish_nfse_created } from '@/broker/messages/nfse/nfse_created'

// Errors
import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import { NfseConflictError } from '@/core/errors/nfse_errors'

// Repositories
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'
import type {
  NfseRepository,
  NfseRequest,
} from '@/core/repositories/nfse/nfse.repository'

// Dados do retorno da Sefin e o status não vêm do cliente.
type CreateNfseBody = Omit<
  NfseRequest,
  | 'status'
  | 'dh_emi'
  | 'chave_acesso'
  | 'n_nfse'
  | 'dh_proc'
  | 'v_issqn'
  | 'v_liq'
  | 'xml'
>

export class CreateNfseUseCase {
  constructor(
    private readonly nfse_repository: NfseRepository,
    private readonly emitente_repository: EmitenteRepository
  ) {}

  async execute(body: CreateNfseBody) {
    const emitente = await this.emitente_repository.find_by_emitente_id(
      body.emitente_id
    )

    if (!emitente) {
      throw new EmitenteNotFoundError()
    }

    const nfse_existente = await this.nfse_repository.find_by_dps(
      body.emitente_id,
      body.tp_amb,
      body.serie,
      body.n_dps
    )

    if (nfse_existente) {
      throw new NfseConflictError(body.serie, body.n_dps)
    }

    // A Sefin rejeita data de emissão atrasada, então ela é a do momento da criação.
    const nfse_data: NfseRequest = {
      ...body,
      dh_emi: new Date(),
      status: 'salva',
    }

    const nfse = await this.nfse_repository.create(nfse_data)

    await publish_nfse_created(nfse)

    return nfse
  }
}
