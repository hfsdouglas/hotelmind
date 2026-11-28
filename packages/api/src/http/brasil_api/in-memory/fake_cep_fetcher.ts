import { CepServiceUnavailableError } from '@/core/errors/cep_errors'
import type { CepAddress } from '@/core/repositories/guest_addresses/cep_lookup.repository'

/** Test double of `fetch_cep` (BrasilAPI): configurable result, records calls. */
export class FakeCepFetcher {
  calls: string[] = []
  private result: CepAddress | null = null
  private unavailable = false

  set_result(result: CepAddress | null): void {
    this.result = result
    this.unavailable = false
  }

  set_unavailable(): void {
    this.unavailable = true
  }

  async fetch(cep: string): Promise<CepAddress | null> {
    this.calls.push(cep)
    if (this.unavailable) throw new CepServiceUnavailableError()
    return this.result ? { ...this.result } : null
  }
}
