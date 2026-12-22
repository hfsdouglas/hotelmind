// Errors
import {
  NfseMensagemNotFoundError,
  NfseNotFoundError,
} from '@/core/errors/nfse_errors'

// Repositories
import type { NfseRepository } from '@/core/repositories/nfse/nfse.repository'
import type { NfseMensagemRepository } from '@/core/repositories/nfse_mensagem/nfse_mensagem.repository'

export class GetNfseMessageUseCase {
  constructor(
    private readonly nfse_repository: NfseRepository,
    private readonly nfse_mensagem_repository: NfseMensagemRepository
  ) {}

  async execute(id: string, mensagem_id: string) {
    const nfse = await this.nfse_repository.find_by_id(id)

    if (!nfse) {
      throw new NfseNotFoundError()
    }

    // A mensagem é buscada pela nota, para não sair de outra nota.
    const mensagem = await this.nfse_mensagem_repository.find_by_id(
      mensagem_id,
      nfse.id
    )

    if (!mensagem) {
      throw new NfseMensagemNotFoundError()
    }

    return mensagem
  }
}
