import type { EmitenteInput } from '@hotelmind/contracts'
import { EmitenteConflictError } from '@/core/errors/emitente_errors'
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'

export class CreateEmitenteUseCase {
  constructor(
    private readonly emitente_repository: EmitenteRepository,
    private readonly encrypt: (value: string) => string
  ) {}

  async execute(input: EmitenteInput) {
    const emitente = await this.emitente_repository.find_by_emitente_id(
      input.emitente_id
    )

    if (emitente) throw new EmitenteConflictError()

    const { certificado, certificado_password, csc_token } = input

    const encrypted = {
      certificado: certificado && this.encrypt(certificado),
      certificado_password:
        certificado_password && this.encrypt(certificado_password),
      csc_token: csc_token && this.encrypt(csc_token),
    }

    return this.emitente_repository.create({
      ...input,
      certificado: encrypted.certificado,
      certificado_password: encrypted.certificado_password,
      csc_token: encrypted.csc_token,
    })
  }
}
