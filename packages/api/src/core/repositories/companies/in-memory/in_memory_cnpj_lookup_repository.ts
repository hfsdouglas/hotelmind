import type { CnpjLookupResult } from '@hotelmind/contracts'
import { CnpjServiceUnavailableError } from '@/core/errors/cnpj_errors'
import type { ICnpjLookupRepository } from '@/core/repositories/companies/cnpj_lookup.repository'

/**
 * Test double of ICnpjLookupRepository: map CNPJ (14 digits) -> result,
 * unavailability flag and the CNPJs it was asked for.
 */
export class InMemoryCnpjLookupRepository implements ICnpjLookupRepository {
  calls: string[] = []
  private readonly results = new Map<string, CnpjLookupResult>()
  private unavailable = false

  set_result(cnpj: string, result: CnpjLookupResult): void {
    this.results.set(cnpj, result)
  }

  set_unavailable(unavailable = true): void {
    this.unavailable = unavailable
  }

  async lookup(cnpj: string): Promise<CnpjLookupResult | null> {
    this.calls.push(cnpj)
    if (this.unavailable) throw new CnpjServiceUnavailableError()
    const result = this.results.get(cnpj)
    return result ? { ...result } : null
  }
}
