import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'
import type { CertificadoService } from '@/core/services/certificado_service'
import type { CryptoService } from '@/core/services/crypto_service'

interface UpdateEmitenteCertBody {
  emitente_id: string
  certificado: string
  certificado_password: string
}

export class UpdateEmitenteCertUseCase {
  constructor(
    private readonly emitente_repository: EmitenteRepository,
    private readonly crypto_service: CryptoService,
    private readonly certificado_service: CertificadoService
  ) {}

  async execute(body: UpdateEmitenteCertBody) {
    const { emitente_id, certificado, certificado_password } = body

    const emitente =
      await this.emitente_repository.find_by_emitente_id(emitente_id)

    if (!emitente) {
      throw new EmitenteNotFoundError()
    }

    // Garante que o arquivo abre com a senha antes de substituir o atual.
    this.certificado_service.extrair_chaves_pem(
      certificado,
      certificado_password
    )

    const certificado_criptografado =
      this.crypto_service.encrypt_if_present(certificado)
    const password_criptografada =
      this.crypto_service.encrypt_if_present(certificado_password)

    const emitente_atualizado = await this.emitente_repository.update(
      emitente_id,
      {
        certificado: certificado_criptografado,
        certificado_password: password_criptografada,
      }
    )

    return emitente_atualizado
  }
}
