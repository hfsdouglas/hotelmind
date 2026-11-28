import type { CepLookupResult } from '@hotelmind/contracts'
import { CepServiceUnavailableError } from '@/core/errors/cep_errors'
import type { ICepLookupRepository } from '@/core/repositories/guest_addresses/cep_lookup.repository'

/** Test double of ICepLookupRepository: configurable result, records calls. */
export class InMemoryCepLookupRepository implements ICepLookupRepository {
  calls: string[] = []
  private result: CepLookupResult | null = null
  private unavailable = false

  set_result(result: CepLookupResult | null): void {
    this.result = result
    this.unavailable = false
  }

  set_unavailable(): void {
    this.unavailable = true
  }

  async lookup(cep: string): Promise<CepLookupResult | null> {
    this.calls.push(cep)
    if (this.unavailable) throw new CepServiceUnavailableError()
    return this.result ? { ...this.result } : null
  }
}
