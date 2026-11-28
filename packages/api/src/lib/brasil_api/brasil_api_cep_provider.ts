import { CepServiceUnavailableError } from '@/core/errors/cep_errors'
import type { CepAddress, CepProvider } from '@/core/services/cep_provider'
import { HttpStatusError } from '@/lib/http/http_errors'
import type { BrasilApiClient } from './brasil_api_client'
import type { BrasilApiAddressV2 } from './brasil_api_types'

const CMUN_PATTERN = /^\d{7}$/
const NOT_FOUND_STATUSES = new Set([400, 404])

/** CepProvider adapter over BrasilAPI CEP v2. */
export class BrasilApiCepProvider implements CepProvider {
  constructor(private readonly client: BrasilApiClient) {}

  async lookup(cep: string): Promise<CepAddress | null> {
    let address: BrasilApiAddressV2
    try {
      address = await this.client.get<BrasilApiAddressV2>(`/cep/v2/${cep}`)
    } catch (error) {
      if (
        error instanceof HttpStatusError &&
        NOT_FOUND_STATUSES.has(error.status)
      ) {
        return null
      }
      // 5xx, timeout, network or any other failure: never a 500 in our API.
      throw new CepServiceUnavailableError()
    }
    return map_address(cep, address)
  }
}

function map_address(cep: string, address: BrasilApiAddressV2): CepAddress {
  const ibge_city = address.ibge?.city
  return {
    cep: address.cep?.replace(/\D/g, '') || cep,
    logradouro: address.street ?? null,
    bairro: address.neighborhood ?? null,
    cidade: address.city,
    estado: address.state,
    cmun:
      typeof ibge_city === 'string' && CMUN_PATTERN.test(ibge_city)
        ? ibge_city
        : null,
  }
}
