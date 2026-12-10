import type { HospedeInput } from '@hotelmind/contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { hospedesService } from '@/api/hospedes.service'

export const HOSPEDES_QUERY_KEY = 'hospedes'

/** Returns the API `message` of an Axios error, or the fallback. */
export function api_error_message(error: unknown, fallback: string): string {
  const message = (error as { response?: { data?: { message?: unknown } } })
    ?.response?.data?.message
  return typeof message === 'string' && message ? message : fallback
}

/** Minimum term length for the guest search (RF02). */
export const HOSPEDE_SEARCH_MIN_LENGTH = 2
/** Maximum results listed by the guest search (RF02). */
export const HOSPEDE_SEARCH_LIMIT = 10

/**
 * Searches the hotel guests by name, phone, CPF or e-mail (`GET /hospedes`).
 * Idle below 2 characters; returns the guests of the first page (up to 10).
 */
export function useHospedeSearch(busca: string) {
  const term = busca.trim()
  return useQuery({
    queryKey: [HOSPEDES_QUERY_KEY, 'search', term],
    queryFn: () =>
      hospedesService.list({
        busca: term,
        limite: HOSPEDE_SEARCH_LIMIT,
        pagina: 1,
      }),
    select: page => page.data,
    enabled: term.length >= HOSPEDE_SEARCH_MIN_LENGTH,
    staleTime: 30_000,
    retry: false,
  })
}

export function useHospede(id: string | undefined) {
  return useQuery({
    queryKey: [HOSPEDES_QUERY_KEY, id],
    queryFn: () => hospedesService.get(id as string),
    enabled: Boolean(id),
    retry: false,
  })
}

export function useCreateHospede() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: HospedeInput) => hospedesService.create(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [HOSPEDES_QUERY_KEY] }),
  })
}

export function useUpdateHospede(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: HospedeInput) => hospedesService.update(id, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [HOSPEDES_QUERY_KEY] }),
  })
}

export function useDeleteHospede() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => hospedesService.remove(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [HOSPEDES_QUERY_KEY] }),
  })
}
