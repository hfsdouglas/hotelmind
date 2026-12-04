import type { CnpjLookupResult } from '@hotelmind/contracts'
import type { ICnpjLookupRepository } from '@/core/repositories/companies/cnpj_lookup.repository'
import { fetch_cnpj } from '@/http/brasil_api/fetch_cnpj'

export type CnpjFetcher = (cnpj: string) => Promise<CnpjLookupResult | null>

/**
 * BrasilAPI only: no fallback, since saved companies are tenant data and
 * must never answer another hotel's lookup.
 */
export class BrasilApiCnpjLookupRepository implements ICnpjLookupRepository {
  constructor(private readonly fetcher: CnpjFetcher = fetch_cnpj) {}

  lookup(cnpj: string): Promise<CnpjLookupResult | null> {
    return this.fetcher(cnpj)
  }
}
