import { CepServiceUnavailableError } from '@/core/errors/cep_errors'
import type { CepAddress, CepProvider } from '@/core/services/cep_provider'

/** Test double of the CepProvider port: configurable result, records calls. */
export class FakeCepProvider implements CepProvider {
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

  async lookup(cep: string): Promise<CepAddress | null> {
    this.calls.push(cep)
    if (this.unavailable) throw new CepServiceUnavailableError()
    return this.result ? { ...this.result } : null
  }
}
