import type { CepLookupResult } from '@hotelmind/contracts'
import { useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

export type CepFetcher = (cep: string) => Promise<CepLookupResult>

export const CEP_UNAVAILABLE_TOAST =
  'Serviço de consulta de endereços indisponível no momento'
export const CEP_NOT_FOUND_TOAST =
  'CEP não encontrado. Preencha o endereço manualmente.'

/**
 * Looks up a CEP once per session (`['ceps', cep]`, never stale, no retry).
 * Failures never throw: they show a toast and resolve to null, so the form
 * stays editable and can be saved.
 */
export function useCepLookup(fetcher: CepFetcher) {
  const query_client = useQueryClient()
  const [pending, setPending] = useState(0)

  const lookup = useCallback(
    async (cep: string): Promise<CepLookupResult | null> => {
      const digits = cep.replace(/\D/g, '')
      setPending(count => count + 1)
      try {
        return await query_client.fetchQuery({
          queryKey: ['ceps', digits],
          queryFn: () => fetcher(digits),
          staleTime: Number.POSITIVE_INFINITY,
          retry: false,
        })
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          toast.warning(CEP_NOT_FOUND_TOAST)
        } else {
          toast.error(CEP_UNAVAILABLE_TOAST)
        }
        return null
      } finally {
        setPending(count => count - 1)
      }
    },
    [query_client, fetcher]
  )

  return { lookup, isLoading: pending > 0 }
}
