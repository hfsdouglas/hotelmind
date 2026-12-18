// Errors
import {
  NfceNotEditableError,
  NfceNotFoundError,
} from '@/core/errors/nfce_errors'

// Repositories
import type {
  NfceRepository,
  NfceRequest,
} from '@/core/repositories/nfce/nfce.repository'

const status_editaveis = ['salva', 'rejeitada']

export class UpdateNfceUseCase {
  constructor(private readonly nfce_repository: NfceRepository) {}

  async execute(
    id: string,
    body: Partial<Omit<NfceRequest, 'itens'>> & { emitente_id: string }
  ) {
    const { emitente_id, ...data } = body

    const nfce = await this.nfce_repository.find_by_id(id, emitente_id)

    if (!nfce) {
      throw new NfceNotFoundError()
    }

    // Nota já enviada à SEFAZ não pode mais ser alterada.
    if (!status_editaveis.includes(nfce.status)) {
      throw new NfceNotEditableError(nfce.status)
    }

    const nfce_atualizada = await this.nfce_repository.update(
      id,
      emitente_id,
      data
    )

    return nfce_atualizada
  }
}
