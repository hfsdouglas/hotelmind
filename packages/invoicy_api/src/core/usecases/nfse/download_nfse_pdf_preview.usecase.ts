// NFS-e
import { DocNFSe } from '@/app/classes/DocNFSe'
import { ler_xml_danfse } from '@/app/utils/ler_xml_danfse'
import { montar_html_danfse } from '@/app/utils/montar_html_danfse'
import { montar_nfse_data } from '@/app/utils/nfse_data'
import { gerar_pdf_a4_base64 } from '@/app/utils/pdf'

// Errors
import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import {
  NfseAlreadyAuthorizedError,
  NfseNotFoundError,
} from '@/core/errors/nfse_errors'

// Repositories
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'
import type { NfseRepository } from '@/core/repositories/nfse/nfse.repository'

// Sem chave de acesso não há QR Code: um pixel transparente ocupa o lugar dele.
const QR_CODE_VAZIO =
  'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='

export class DownloadNfsePdfPreviewUseCase {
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

    // O DANFSe lê a NFS-e da Sefin; no preview, a DPS vai dentro de uma NFS-e vazia.
    const nfse_xml = `<NFSe><infNFSe>${xml.replace(/^<\?xml[^>]*\?>/, '')}</infNFSe></NFSe>`
    const dados = ler_xml_danfse(nfse_xml)

    const html = montar_html_danfse(dados, QR_CODE_VAZIO, true)

    const pdf_base64 = await gerar_pdf_a4_base64(html)

    const pdf = Buffer.from(pdf_base64, 'base64')

    return pdf
  }
}
