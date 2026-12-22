// NFC-e
import { ler_xml_danfce } from '@/app/utils/ler_xml_danfce'
import { montar_html_danfce } from '@/app/utils/montar_html_danfce'
import { gerar_pdf_base64 } from '@/app/utils/pdf'
import { format_data_hora, is_uf } from '@/app/utils/uf'

// Errors
import {
  NfceNotAuthorizedError,
  NfceNotFoundError,
  NfceXmlNotFoundError,
} from '@/core/errors/nfce_errors'

// Repositories
import type { NfceRepository } from '@/core/repositories/nfce/nfce.repository'

// Services
import type { QrCodeService } from '@/core/services/qrcode_service'

export class DownloadNfcePdfUseCase {
  constructor(
    private readonly nfce_repository: NfceRepository,
    private readonly qrcode_service: QrCodeService
  ) {}

  async execute(id: string) {
    const nfce = await this.nfce_repository.find_by_id(id)

    if (!nfce) {
      throw new NfceNotFoundError()
    }

    // O DANFE leva o protocolo, então só existe para nota autorizada.
    if (nfce.status !== 'autorizada' || !nfce.protocolo) {
      throw new NfceNotAuthorizedError(nfce.status)
    }

    if (!nfce.data_autorizacao) {
      throw new NfceNotAuthorizedError(nfce.status)
    }

    if (!nfce.xml) {
      throw new NfceXmlNotFoundError()
    }

    // O DANFE sai do XML autorizado, sem recalcular a nota.
    const dados = ler_xml_danfce(nfce.xml)

    const qrcode_imagem = await this.qrcode_service.gerar_imagem(
      dados.url_qrcode
    )

    // A data de autorização é impressa no horário local do emitente.
    let data_autorizacao = nfce.data_autorizacao.toISOString()

    if (is_uf(dados.emitente.estado)) {
      data_autorizacao = format_data_hora(
        nfce.data_autorizacao,
        dados.emitente.estado
      )
    }

    const html = montar_html_danfce(
      dados,
      {
        numero: nfce.protocolo,
        data_autorizacao: data_autorizacao
          .slice(0, 19)
          .replace(/^(\d{4})-(\d{2})-(\d{2})T/, '$3/$2/$1 '),
      },
      qrcode_imagem
    )

    const pdf_base64 = await gerar_pdf_base64(html)

    const pdf = Buffer.from(pdf_base64, 'base64')

    return pdf
  }
}
