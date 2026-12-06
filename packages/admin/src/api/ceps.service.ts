import type { CepLookupResult } from '@hotelmind/contracts'
import { api } from '@/lib/axios'

export function lookup_cep(cep: string): Promise<CepLookupResult> {
  return api
    .get<CepLookupResult>(`/ceps/${encodeURIComponent(cep)}`)
    .then(r => r.data)
}
