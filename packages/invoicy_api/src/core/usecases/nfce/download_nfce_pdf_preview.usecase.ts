// NFC-e
import { DocNFe } from '@/app/classes/DocNFCe'
import { ler_xml_danfce } from '@/app/utils/ler_xml_danfce'
import { montar_html_danfce } from '@/app/utils/montar_html_danfce'
import { montar_nfce_data } from '@/app/utils/nfce_data'
import { gerar_pdf_base64 } from '@/app/utils/pdf'

// Errors
import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import {
  NfceAlreadyAuthorizedError,
  NfceNotFoundError,
} from '@/core/errors/nfce_errors'

// Repositories
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'
import type { NfceRepository } from '@/core/repositories/nfce/nfce.repository'

// Services
import type { QrCodeService } from '@/core/services/qrcode_service'

export class DownloadNfcePdfPreviewUseCase {
  constructor(
    private readonly nfce_repository: NfceRepository,
    private readonly emitente_repository: EmitenteRepository,
    private readonly qrcode_service: QrCodeService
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

    // O DANFE sai do XML sem assinatura e sem protocolo.
    const dados = ler_xml_danfce(xml)

    const qrcode_imagem = await this.qrcode_service.gerar_imagem(
      dados.url_qrcode
    )

    const html = montar_html_danfce(dados, null, qrcode_imagem)

    const pdf_base64 = await gerar_pdf_base64(html)

    const pdf = Buffer.from(pdf_base64, 'base64')

    return pdf
  }
}
