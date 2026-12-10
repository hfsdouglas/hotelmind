import { CepServiceUnavailableError } from '@/core/errors/cep_errors'
import type { CepAddress } from '@/core/repositories/hospede_enderecos/cep_lookup.repository'
import {
  BrasilApiError,
  type BrasilApiProvider,
  brasil_api,
} from '@/lib/brasil_api'
import type { BrasilApiAddressV2 } from './brasil_api_cep_types'

const CMUN_PATTERN = /^\d{7}$/
const NOT_FOUND_STATUSES = new Set([400, 404])

/**
 * `GET /cep/v2/{cep}` mapped to the public address. Returns null when the
 * CEP does not exist (400/404) and throws CepServiceUnavailableError on any
 * other failure (5xx, timeout, network), never a 500 in our API.
 */
export async function fetch_cep(
  cep: string,
  provider: BrasilApiProvider = brasil_api
): Promise<CepAddress | null> {
  let address: BrasilApiAddressV2
  try {
    address = await provider.get<BrasilApiAddressV2>(`/cep/v2/${cep}`)
  } catch (error) {
    if (
      error instanceof BrasilApiError &&
      error.status !== null &&
      NOT_FOUND_STATUSES.has(error.status)
    ) {
      return null
    }
    throw new CepServiceUnavailableError()
  }
  return map_address(cep, address)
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
