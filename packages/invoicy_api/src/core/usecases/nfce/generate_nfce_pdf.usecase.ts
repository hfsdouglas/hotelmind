// NFC-e
import { DocNFe } from '@/app/classes/DocNFCe'
import { NFCeError } from '@/app/errors/NFCeError'
import { montar_nfce_data } from '@/app/utils/nfce_data'

// Errors
import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import {
  NfceNotAuthorizedError,
  NfceNotFoundError,
} from '@/core/errors/nfce_errors'

// Repositories
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'
import type { NfceRepository } from '@/core/repositories/nfce/nfce.repository'

// Services
import type { CertificadoService } from '@/core/services/certificado_service'
import type { CryptoService } from '@/core/services/crypto_service'
import type { QrCodeService } from '@/core/services/qrcode_service'

export class GenerateNfcePdfUseCase {
  constructor(
    private readonly nfce_repository: NfceRepository,
    private readonly emitente_repository: EmitenteRepository,
    private readonly crypto_service: CryptoService,
    private readonly certificado_service: CertificadoService,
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

    const { emitente_id } = nfce

    const emitente =
      await this.emitente_repository.find_by_emitente_id(emitente_id)

    if (!emitente) {
      throw new EmitenteNotFoundError()
    }

    const credenciais =
      await this.emitente_repository.get_certificado_password(emitente_id)

    const pfx = this.crypto_service.decrypt_if_present(credenciais?.certificado)
    const senha = this.crypto_service.decrypt_if_present(
      credenciais?.certificado_password
    )

    if (!pfx || !senha) {
      throw new NFCeError(`Emitente da nota ${nfce.id} sem certificado.`)
    }

    const { chave_privada, certificado } =
      this.certificado_service.extrair_chaves_pem(pfx, senha)

    const doc_nfce = new DocNFe({
      nfce: montar_nfce_data(nfce, emitente),
      ambiente: nfce.ambiente,
      chave_privada,
      certificado,
    })

    // O XML é remontado só para obter a URL do QR Code e a da consulta.
    const nota = doc_nfce.makeXML()

    const qrcode_imagem = await this.qrcode_service.gerar_imagem(
      nota.url_qrcode
    )

    const pdf_base64 = await doc_nfce.makeDANFCE(
      nota,
      { numero: nfce.protocolo, data_autorizacao: nfce.data_autorizacao },
      qrcode_imagem
    )

    const pdf = Buffer.from(pdf_base64, 'base64')

    return pdf
  }
}
