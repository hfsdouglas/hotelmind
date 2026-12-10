import type { CepLookupResult } from '@hotelmind/contracts'
import { CepInvalidError, CepNotFoundError } from '@/core/errors/cep_errors'
import type { ICepLookupRepository } from '@/core/repositories/hospede_enderecos/cep_lookup.repository'

const CEP_PATTERN = /^\d{5}-?\d{3}$/

/**
 * Validates the CEP and resolves it through the lookup repository (provider
 * and fallback live there). Throws CepInvalidError, CepNotFoundError or
 * CepServiceUnavailableError.
 */
export class LookupCepUseCase {
  constructor(private readonly cep_lookup: ICepLookupRepository) {}

  async execute(raw_cep: string): Promise<CepLookupResult> {
    const cep = (raw_cep ?? '').trim()
    if (!CEP_PATTERN.test(cep)) throw new CepInvalidError()

    const result = await this.cep_lookup.lookup(cep.replace('-', ''))
    if (!result) throw new CepNotFoundError()
    return pick_result(result)
  }
}

/** Explicit projection: only the 6 public address fields and the source. */
function pick_result(result: CepLookupResult): CepLookupResult {
  return {
    cep: result.cep,
    logradouro: result.logradouro,
    bairro: result.bairro,
    cidade: result.cidade,
    estado: result.estado,
    cmun: result.cmun,
    source: result.source,
  }
}
