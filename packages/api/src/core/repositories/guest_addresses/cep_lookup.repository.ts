import type { CepLookupResult } from '@hotelmind/contracts'

/** Public address data of a CEP: never owner data (hotel, guest, partner). */
export type CepAddress = Omit<CepLookupResult, 'source'>

/** A saved public address with its last update, used to pick the newest. */
export interface SavedCepAddress extends CepAddress {
  updated_at: Date
}

/**
 * Read-only CEP lookup over one address table, across hotels on purpose:
 * returns only the public columns of the most recently updated Brazilian
 * address with `cmun`, `cidade` and `estado`; never owner data (ids, hotel,
 * owner, number, complement). Implemented by every address repository.
 */
export interface ICepAddressSource {
  find_latest_by_cep(cep: string): Promise<SavedCepAddress | null>
}

/**
 * CEP lookup contract. Swapping the CEP provider means a new implementation
 * of this interface and a new alias in `core/repositories/index.ts`.
 */
export interface ICepLookupRepository {
  /**
   * Resolves an 8-digit CEP. Returns null when the CEP does not exist and
   * throws CepServiceUnavailableError when no address can be resolved.
   */
  lookup(cep: string): Promise<CepLookupResult | null>
}
