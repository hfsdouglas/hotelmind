import type { CepLookupResult } from '@hotelmind/contracts'
import { api } from '@/lib/axios'

/** Authenticated lookup (hotel JWT). `cep` with 8 digits, hyphen optional. */
export function lookup_cep(cep: string): Promise<CepLookupResult> {
  return api
    .get<CepLookupResult>(`/ceps/${encodeURIComponent(cep)}`)
    .then(r => r.data)
}

/** Public FNRH lookup, authorized by the FNRH link token. */
export function lookup_public_cep(
  token: string,
  cep: string
): Promise<CepLookupResult> {
  return api
    .get<CepLookupResult>(
      `/reservas/publico/${encodeURIComponent(token)}/ceps/${encodeURIComponent(cep)}`
    )
    .then(r => r.data)
}
