import { EmitenteUnauthorizedError } from '@/core/errors/emitente_errors'
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'
import type { CryptoService } from '@/core/services/crypto_service'
import type { HashService } from '@/core/services/hash_service'

interface GetEmitenteKeysBody {
  emitente_id: string
  certificado_password: string
}

export class GetEmitenteKeysUseCase {
  constructor(
    private readonly emitente_repository: EmitenteRepository,
    private readonly crypto_service: CryptoService,
    private readonly hash_service: HashService
  ) {}

  /**
   * O segredo é salvo só como hash e não pode ser lido de volta: a consulta
   * gera um segredo novo, que invalida o anterior. Emitente inexistente e
   * senha errada têm o mesmo erro, para não revelar quais emitentes existem.
   */
  async execute(body: GetEmitenteKeysBody) {
    const { emitente_id, certificado_password } = body

    const emitente =
      await this.emitente_repository.find_by_emitente_id(emitente_id)

    if (!emitente) {
      throw new EmitenteUnauthorizedError()
    }

    const salvo =
      await this.emitente_repository.get_certificado_password(emitente_id)

    if (!salvo?.certificado_password) {
      throw new EmitenteUnauthorizedError()
    }

    const senha_confere = this.crypto_service.matches_encrypted(
      certificado_password,
      salvo.certificado_password
    )

    if (!senha_confere) {
      throw new EmitenteUnauthorizedError()
    }

    const invoicy_secret = this.crypto_service.generate_secret()
    const invoicy_secret_hash = await this.hash_service.hash(invoicy_secret)

    await this.emitente_repository.update(emitente_id, {
      invoicy_secret: invoicy_secret_hash,
    })

    return { emitente_id, invoicy_key: emitente.invoicy_key, invoicy_secret }
  }
}
