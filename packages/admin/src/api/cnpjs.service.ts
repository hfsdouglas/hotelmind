import type { CnpjLookupResult } from '@hotelmind/contracts'
import { api } from '@/lib/axios'

/** Authenticated lookup (platform operator, admin JWT). `cnpj` with 14 digits, mask optional. */
export function lookup_cnpj(cnpj: string): Promise<CnpjLookupResult> {
  return api
    .get<CnpjLookupResult>(`/admin/cnpjs/${encodeURIComponent(cnpj)}`)
    .then(r => r.data)
}
