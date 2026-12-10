import type { CepLookupResult } from '@hotelmind/contracts'
import { CepServiceUnavailableError } from '@/core/errors/cep_errors'
import type {
  CepAddress,
  ICepLookupRepository,
} from '@/core/repositories/hospede_enderecos/cep_lookup.repository'
import type { CepFallbackService } from '@/core/services/cep_fallback_service'
import { fetch_cep } from '@/http/brasil_api/fetch_cep'

export type CepFetcher = (cep: string) => Promise<CepAddress | null>

/**
 * BrasilAPI first; the saved addresses (CepFallbackService) answer when it is
 * unavailable or does not find the CEP. A "not found" is not trusted alone:
 * BrasilAPI also answers 404 when all its own CEP services fail.
 */
export class BrasilApiCepLookupRepository implements ICepLookupRepository {
  constructor(
    private readonly fallback: CepFallbackService,
    private readonly fetcher: CepFetcher = fetch_cep
  ) {}

  async lookup(cep: string): Promise<CepLookupResult | null> {
    let unavailable: CepServiceUnavailableError | null = null
    try {
      const address = await this.fetcher(cep)
      if (address) return { ...pick_address(address), source: 'brasil_api' }
    } catch (err) {
      if (!(err instanceof CepServiceUnavailableError)) throw err
      unavailable = err
    }

    const saved = await this.fallback.find_by_cep(cep)
    if (saved) return { ...pick_address(saved), source: 'system' }
    if (unavailable) throw unavailable
    return null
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
