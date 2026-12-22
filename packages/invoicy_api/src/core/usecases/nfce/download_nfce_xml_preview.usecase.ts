// NFC-e
import { DocNFe } from '@/app/classes/DocNFCe'
import { montar_nfce_data } from '@/app/utils/nfce_data'

// Errors
import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import {
  NfceAlreadyAuthorizedError,
  NfceNotFoundError,
} from '@/core/errors/nfce_errors'

// Repositories
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'
import type { NfceRepository } from '@/core/repositories/nfce/nfce.repository'

export class DownloadNfceXmlPreviewUseCase {
  constructor(
    private readonly nfce_repository: NfceRepository,
    private readonly emitente_repository: EmitenteRepository
  ) {}

  async execute(id: string) {
    const nfce = await this.nfce_repository.find_by_id(id)

    if (!nfce) {
      throw new NfceNotFoundError()
    }

    // Nota autorizada tem o documento oficial, que não é preview.
    if (nfce.status === 'autorizada') {
      throw new NfceAlreadyAuthorizedError()
    }

    const emitente = await this.emitente_repository.find_by_emitente_id(
      nfce.emitente_id
    )

    if (!emitente) {
      throw new EmitenteNotFoundError()
    }

    const nfce_data = montar_nfce_data(nfce, emitente)

    // Sem chave e certificado, o XML sai sem assinatura.
    const doc_nfce = new DocNFe({
      nfce: nfce_data,
      ambiente: nfce.ambiente,
    })

    const { xml } = doc_nfce.makeXML()

    return xml
  }
}
