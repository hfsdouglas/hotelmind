// Errors
import {
  NfseNotAuthorizedError,
  NfseNotFoundError,
  NfseXmlNotFoundError,
} from '@/core/errors/nfse_errors'

// Repositories
import type { NfseRepository } from '@/core/repositories/nfse/nfse.repository'

export class DownloadNfseXmlUseCase {
  constructor(private readonly nfse_repository: NfseRepository) {}

  async execute(id: string) {
    const nfse = await this.nfse_repository.find_by_id(id)

    if (!nfse) {
      throw new NfseNotFoundError()
    }

    if (nfse.status !== 'autorizada') {
      throw new NfseNotAuthorizedError(nfse.status)
    }

    // O XML salvo é a NFS-e gerada e assinada pela Sefin Nacional.
    if (!nfse.xml) {
      throw new NfseXmlNotFoundError()
    }

    return nfse.xml
  }
}
