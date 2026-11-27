import type { GuestInput } from '@hotelmind/contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { guestsService } from '@/api/guests.service'

export const GUESTS_QUERY_KEY = 'guests'

/** Returns the API `message` of an Axios error, or the fallback. */
export function api_error_message(error: unknown, fallback: string): string {
  const message = (error as { response?: { data?: { message?: unknown } } })
    ?.response?.data?.message
  return typeof message === 'string' && message ? message : fallback
}

export function useGuest(id: string | undefined) {
  return useQuery({
    queryKey: [GUESTS_QUERY_KEY, id],
    queryFn: () => guestsService.get(id as string),
    enabled: Boolean(id),
    retry: false,
  })
}

export function useCreateGuest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: GuestInput) => guestsService.create(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [GUESTS_QUERY_KEY] }),
  })
}

export function useUpdateGuest(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: GuestInput) => guestsService.update(id, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [GUESTS_QUERY_KEY] }),
  })
}

export function useDeleteGuest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => guestsService.remove(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [GUESTS_QUERY_KEY] }),
  })
}
