import { decrypt, encrypt, generate_secret, safe_equal } from '@/lib/crypto'

export interface CryptoProvider {
  encrypt(value: string): string
  decrypt(value: string): string
  generate_secret(): string
  safe_equal(a: string, b: string): boolean
}

const default_provider: CryptoProvider = {
  encrypt,
  decrypt,
  generate_secret,
  safe_equal,
}

export class CryptoService {
  constructor(private readonly provider: CryptoProvider = default_provider) {}

  encrypt_if_present(value: string | null | undefined): string | null {
    if (!value) {
      return null
    }

    return this.provider.encrypt(value)
  }

  decrypt_if_present(value: string | null | undefined): string | null {
    if (!value) {
      return null
    }

    return this.provider.decrypt(value)
  }

  /** Devolve um segredo aleatório de 64 caracteres hexadecimais. */
  generate_secret(): string {
    return this.provider.generate_secret()
  }

  /** Devolve se o valor informado é igual ao salvo criptografado. */
  matches_encrypted(value: string, encrypted: string): boolean {
    const decrypted = this.provider.decrypt(encrypted)

    return this.provider.safe_equal(value, decrypted)
  }
}
