import type { CepAddress } from '@/core/services/cep_provider'

/**
 * Read-only fallback over every saved address table (all hotels). Returns only
 * the public projection of the most recently updated Brazilian address with
 * a `cmun`; never owner data.
 */
export interface ICepAddressRepository {
  find_by_cep(cep: string): Promise<CepAddress | null>
}
