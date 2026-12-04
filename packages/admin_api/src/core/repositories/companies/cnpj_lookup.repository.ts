import type { CnpjLookupResult } from '@hotelmind/contracts'

/**
 * CNPJ lookup contract (public Receita data, never tenant data). Swapping the
 * provider means a new implementation of this interface and a new alias in
 * `core/repositories/index.ts`.
 */
export interface ICnpjLookupRepository {
  /**
   * Resolves a 14-digit CNPJ. Returns null when the CNPJ does not exist and
   * throws CnpjServiceUnavailableError when the provider is unavailable.
   */
  lookup(cnpj: string): Promise<CnpjLookupResult | null>
}
