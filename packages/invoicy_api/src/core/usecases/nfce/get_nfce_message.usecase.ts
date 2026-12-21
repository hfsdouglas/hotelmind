// Errors
import {
  NfceMensagemNotFoundError,
  NfceNotFoundError,
} from '@/core/errors/nfce_errors'

// Repositories
import type { NfceRepository } from '@/core/repositories/nfce/nfce.repository'
import type { NfceMensagemRepository } from '@/core/repositories/nfce_mensagem/nfce_mensagem.repository'

export class GetNfceMessageUseCase {
  constructor(
    private readonly nfce_repository: NfceRepository,
    private readonly nfce_mensagem_repository: NfceMensagemRepository
  ) {}

  async execute(id: string, mensagem_id: string) {
    const nfce = await this.nfce_repository.find_by_id(id)

    if (!nfce) {
      throw new NfceNotFoundError()
    }

    // A mensagem é buscada pela nota, para não sair de outra nota.
    const mensagem = await this.nfce_mensagem_repository.find_by_id(
      mensagem_id,
      nfce.id
    )

    if (!mensagem) {
      throw new NfceMensagemNotFoundError()
    }

    return mensagem
  }
}
