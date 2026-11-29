import type { CnpjLookupResult } from '@hotelmind/contracts'
import { api } from '@/lib/axios'

/** Authenticated lookup (hotel JWT). `cnpj` with 14 digits, mask optional. */
export function lookup_cnpj(cnpj: string): Promise<CnpjLookupResult> {
  return api
    .get<CnpjLookupResult>(`/cnpjs/${encodeURIComponent(cnpj)}`)
    .then(r => r.data)
}
