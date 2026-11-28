import type { CepLookupResult } from '@hotelmind/contracts'

/** Public address data of a CEP: never owner data (hotel, guest, partner). */
export type CepAddress = Omit<CepLookupResult, 'source'>

/** External CEP lookup (port). Adapters live in `lib/`. */
export interface CepProvider {
  /**
   * Resolves the 8-digit CEP. Returns null when the CEP does not exist and
   * throws CepServiceUnavailableError when the service cannot answer.
   */
  lookup(cep: string): Promise<CepAddress | null>
}
