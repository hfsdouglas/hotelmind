import type { GuestLookupParams, GuestLookupResult } from '@hotelmind/contracts'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { guestsService } from '@/api/guests.service'
import { GUESTS_QUERY_KEY } from '@/hooks/use_guests'

const LOOKUP_STALE_TIME = 30_000

function lookup_key(params: GuestLookupParams) {
  return 'telefone' in params
    ? ([GUESTS_QUERY_KEY, 'lookup', 'telefone', params.telefone] as const)
    : ([GUESTS_QUERY_KEY, 'lookup', 'email', params.email] as const)
}

/**
 * Background exact lookup by phone or e-mail (`GET /guests/lookup`), cached
 * for 30 s and never retried. Failures are silent: they resolve to null so the
 * form stays editable (RF07, RNF03).
 */
export function useGuestContactLookup() {
  const query_client = useQueryClient()
  const [pending, setPending] = useState(0)

  const lookup = useCallback(
    async (params: GuestLookupParams): Promise<GuestLookupResult | null> => {
      setPending(count => count + 1)
      try {
        return await query_client.fetchQuery({
          queryKey: lookup_key(params),
          queryFn: () => guestsService.lookup(params),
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
