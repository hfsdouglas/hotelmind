import type { CepLookupResult } from '@hotelmind/contracts'
import {
  CepInvalidError,
  CepNotFoundError,
  CepServiceUnavailableError,
} from '@/core/errors/cep_errors'
import type { ICepAddressRepository } from '@/core/repositories/ceps/cep_address.repository'
import type { CepProvider } from '@/core/services/cep_provider'

const CEP_PATTERN = /^\d{5}-?\d{3}$/

/**
 * Provider first. The saved addresses are a fallback used only when the
 * provider is unavailable; a "not found" answer is final.
 */
export class LookupCepUseCase {
  constructor(
    private readonly repo: ICepAddressRepository,
    private readonly provider: CepProvider
  ) {}

  async execute(raw_cep: string): Promise<CepLookupResult> {
    const cep = (raw_cep ?? '').trim()
    if (!CEP_PATTERN.test(cep)) throw new CepInvalidError()
    const digits = cep.replace('-', '')

    try {
      const address = await this.provider.lookup(digits)
      if (!address) throw new CepNotFoundError()
      return { ...pick_address(address), source: 'brasil_api' }
    } catch (err) {
      if (!(err instanceof CepServiceUnavailableError)) throw err
    }

    const saved = await this.repo.find_by_cep(digits)
    if (!saved) throw new CepServiceUnavailableError()
    return { ...pick_address(saved), source: 'system' }
  }
}

/** Explicit projection: only the 6 public address fields leave the use case. */
function pick_address(
  address: CepLookupResult | Omit<CepLookupResult, 'source'>
) {
  return {
    cep: address.cep,
    logradouro: address.logradouro,
    bairro: address.bairro,
    cidade: address.cidade,
    estado: address.estado,
    cmun: address.cmun,
  }
}
