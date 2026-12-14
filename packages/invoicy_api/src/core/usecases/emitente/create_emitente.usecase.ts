import { EmitenteConflictError } from '@/core/errors/emitente_errors'
import type {
  EmitenteRepository,
  EmitenteRequest,
} from '@/core/repositories/emitente/emitente.repository'
import type { CryptoService } from '@/core/services/crypto_service'

export class CreateEmitenteUseCase {
  constructor(
    private readonly emitente_repository: EmitenteRepository,
    private readonly crypto_service: CryptoService
  ) {}

  async execute(body: EmitenteRequest) {
    const emitente_existente =
      await this.emitente_repository.find_by_emitente_id(body.emitente_id)

    if (emitente_existente) {
      throw new EmitenteConflictError()
    }

    // Os segredos são criptografados antes de serem salvos.
    const certificado = this.crypto_service.encrypt_if_present(body.certificado)
    const certificado_password = this.crypto_service.encrypt_if_present(
      body.certificado_password
    )
    const csc_token = this.crypto_service.encrypt_if_present(body.csc_token)

    const emitente_data: EmitenteRequest = {
      ...body,
      certificado,
      certificado_password,
      csc_token,
    }

    const emitente = await this.emitente_repository.create(emitente_data)

    return emitente
  }
}
