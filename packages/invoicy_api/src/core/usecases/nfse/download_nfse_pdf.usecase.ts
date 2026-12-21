// NFS-e
import { ler_xml_danfse } from '@/app/utils/ler_xml_danfse'
import { montar_html_danfse } from '@/app/utils/montar_html_danfse'
import { gerar_pdf_a4_base64 } from '@/app/utils/pdf'

// Errors
import {
  NfseNotAuthorizedError,
  NfseNotFoundError,
  NfseXmlNotFoundError,
} from '@/core/errors/nfse_errors'

// Repositories
import type { NfseRepository } from '@/core/repositories/nfse/nfse.repository'

// Services
import type { QrCodeService } from '@/core/services/qrcode_service'

// Consulta pública da NFS-e: a chave de acesso vai depois do sinal de igual.
const URL_CONSULTA = 'https://www.nfse.gov.br/ConsultaPublica/?tpc=1&chave='

export class DownloadNfsePdfUseCase {
  constructor(
    private readonly nfse_repository: NfseRepository,
    private readonly qrcode_service: QrCodeService
  ) {}

  async execute(id: string) {
    const nfse = await this.nfse_repository.find_by_id(id)

    if (!nfse) {
      throw new NfseNotFoundError()
    }

    // O DANFSe sai da NFS-e gerada pela Sefin, então só existe para nota autorizada.
    if (nfse.status !== 'autorizada') {
      throw new NfseNotAuthorizedError(nfse.status)
    }

    if (!nfse.xml) {
      throw new NfseXmlNotFoundError()
    }

    // O DANFSe só imprime o que consta no XML, sem recalcular a nota.
    const dados = ler_xml_danfse(nfse.xml)

    const qrcode_imagem = await this.qrcode_service.gerar_imagem(
      `${URL_CONSULTA}${dados.chave}`
    )

    const html = montar_html_danfse(dados, qrcode_imagem)

    const pdf_base64 = await gerar_pdf_a4_base64(html)

    const pdf = Buffer.from(pdf_base64, 'base64')

    return pdf
  }
}
