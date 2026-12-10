import type {
  HospedeLookupParams,
  HospedeLookupResult,
} from '@hotelmind/contracts'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { hospedesService } from '@/api/hospedes.service'
import { HOSPEDES_QUERY_KEY } from '@/hooks/use_hospedes'

const LOOKUP_STALE_TIME = 30_000

function lookup_key(params: HospedeLookupParams) {
  return 'telefone' in params
    ? ([HOSPEDES_QUERY_KEY, 'lookup', 'telefone', params.telefone] as const)
    : ([HOSPEDES_QUERY_KEY, 'lookup', 'email', params.email] as const)
}

/**
 * Background exact lookup by phone or e-mail (`GET /hospedes/lookup`), cached
 * for 30 s and never retried. Failures are silent: they resolve to null so the
 * form stays editable (RF07, RNF03).
 */
export function useContatoHospedeLookup() {
  const query_client = useQueryClient()
  const [pending, setPending] = useState(0)

  const lookup = useCallback(
    async (
      params: HospedeLookupParams
    ): Promise<HospedeLookupResult | null> => {
      setPending(count => count + 1)
      try {
        return await query_client.fetchQuery({
          queryKey: lookup_key(params),
          queryFn: () => hospedesService.lookup(params),
          staleTime: LOOKUP_STALE_TIME,
          retry: false,
        })
      } catch {
        return null
      } finally {
        setPending(count => count - 1)
      }
    },
    [query_client]
  )

  return { lookup, isLoading: pending > 0 }
}
