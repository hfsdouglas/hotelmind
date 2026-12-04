import type { CepLookupResult } from '@hotelmind/contracts'
import { CepServiceUnavailableError } from '@/core/errors/cep_errors'
import type {
  CepAddress,
  ICepLookupRepository,
} from '@/core/repositories/guest_addresses/cep_lookup.repository'
import type { CepFallbackService } from '@/core/services/cep_fallback_service'
import { fetch_cep } from '@/http/brasil_api/fetch_cep'

export type CepFetcher = (cep: string) => Promise<CepAddress | null>

/**
 * BrasilAPI first. The saved addresses (CepFallbackService) are used only
 * when BrasilAPI is unavailable; a "not found" answer is final.
 */
export class BrasilApiCepLookupRepository implements ICepLookupRepository {
  constructor(
    private readonly fallback: CepFallbackService,
    private readonly fetcher: CepFetcher = fetch_cep
  ) {}

  async lookup(cep: string): Promise<CepLookupResult | null> {
    try {
      const address = await this.fetcher(cep)
      return address ? { ...pick_address(address), source: 'brasil_api' } : null
    } catch (err) {
      if (!(err instanceof CepServiceUnavailableError)) throw err
    }

    const saved = await this.fallback.find_by_cep(cep)
    if (!saved) throw new CepServiceUnavailableError()
    return { ...pick_address(saved), source: 'system' }
  }
}

/** Explicit projection: only the 6 public address fields leave the lookup. */
function pick_address(address: CepAddress): CepAddress {
  return {
    cep: address.cep,
    logradouro: address.logradouro,
    bairro: address.bairro,
    cidade: address.cidade,
    estado: address.estado,
    cmun: address.cmun,
  }
}
