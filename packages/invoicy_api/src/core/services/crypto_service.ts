import { decrypt, encrypt } from '@/lib/crypto'

export interface CryptoProvider {
  encrypt(value: string): string
  decrypt(value: string): string
}

const default_provider: CryptoProvider = { encrypt, decrypt }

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
}
