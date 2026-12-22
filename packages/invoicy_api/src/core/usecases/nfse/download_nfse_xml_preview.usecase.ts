// NFS-e
import { DocNFSe } from '@/app/classes/DocNFSe'
import { montar_nfse_data } from '@/app/utils/nfse_data'

// Errors
import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import {
  NfseAlreadyAuthorizedError,
  NfseNotFoundError,
} from '@/core/errors/nfse_errors'

// Repositories
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'
import type { NfseRepository } from '@/core/repositories/nfse/nfse.repository'

export class DownloadNfseXmlPreviewUseCase {
  constructor(
    private readonly nfse_repository: NfseRepository,
    private readonly emitente_repository: EmitenteRepository
  ) {}

  async execute(id: string) {
    const nfse = await this.nfse_repository.find_by_id(id)

    if (!nfse) {
      throw new NfseNotFoundError()
    }

    // Nota autorizada tem o documento oficial, que não é preview.
    if (nfse.status === 'autorizada') {
      throw new NfseAlreadyAuthorizedError()
    }

    const emitente = await this.emitente_repository.find_by_emitente_id(
      nfse.emitente_id
    )

    if (!emitente) {
      throw new EmitenteNotFoundError()
    }

    const nfse_data = montar_nfse_data(nfse, emitente)

    // Sem chave e certificado, o XML sai sem assinatura.
    const doc_nfse = new DocNFSe({
      nfse: nfse_data,
      ambiente: nfse.tp_amb,
    })

    const { xml } = doc_nfse.makeXML()

    return xml
  }
}
