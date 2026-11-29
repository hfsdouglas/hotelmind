import type { CnpjLookupResult } from '@hotelmind/contracts'
import { useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

export type CnpjFetcher = (cnpj: string) => Promise<CnpjLookupResult>

export const CNPJ_UNAVAILABLE_TOAST =
  'Serviço de consulta de CNPJ indisponível no momento'
export const CNPJ_NOT_FOUND_TOAST =
  'CNPJ não encontrado. Preencha os dados manualmente.'
export const CNPJ_INVALID_TOAST = 'CNPJ inválido.'

/**
 * Looks up a CNPJ once per session (`['cnpjs', digits]`, never stale, no
 * retry); failures are not cached. Failures never throw: they show a toast
 * and resolve to null, so the form stays editable and can be saved.
 */
export function useCnpjLookup(fetcher: CnpjFetcher) {
  const query_client = useQueryClient()
  const [pending, setPending] = useState(0)

  const lookup = useCallback(
    async (cnpj: string): Promise<CnpjLookupResult | null> => {
      const digits = cnpj.replace(/\D/g, '')
      setPending(count => count + 1)
      try {
        return await query_client.fetchQuery({
          queryKey: ['cnpjs', digits],
          queryFn: () => fetcher(digits),
          staleTime: Number.POSITIVE_INFINITY,
          retry: false,
        })
      } catch (error) {
        const status = isAxiosError(error) ? error.response?.status : undefined
        if (status === 404) {
          toast.warning(CNPJ_NOT_FOUND_TOAST)
        } else if (status === 400) {
          toast.warning(CNPJ_INVALID_TOAST)
        } else {
          toast.error(CNPJ_UNAVAILABLE_TOAST)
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
