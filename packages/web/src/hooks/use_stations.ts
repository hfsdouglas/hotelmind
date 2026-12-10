import type {
  StationInput,
  StationListParams,
  StationUpdateInput,
} from '@hotelmind/contracts'
import {
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { stationsService } from '@/api/stations.service'

export { api_error_message } from '@/hooks/use_hospedes'

export const STATIONS_QUERY_KEY = 'stations'

/** Paginated list of the hotel stations (suspense). */
export function useStations(params: StationListParams) {
  return useSuspenseQuery({
    queryKey: [STATIONS_QUERY_KEY, 'list', params],
    queryFn: () => stationsService.list(params),
  })
}

/** One station with its tables; errors (404) are returned, not thrown. */
export function useStation(id: string | undefined) {
  return useQuery({
    queryKey: [STATIONS_QUERY_KEY, id],
    queryFn: () => stationsService.get(id as string),
    enabled: Boolean(id),
    retry: false,
  })
}

function useInvalidateStations() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: [STATIONS_QUERY_KEY] })
}

export function useCreateStation() {
  const invalidate = useInvalidateStations()
  return useMutation({
    mutationFn: (input: StationInput) => stationsService.create(input),
    onSuccess: invalidate,
  })
}

export function useUpdateStation(id: string) {
  const invalidate = useInvalidateStations()
  return useMutation({
    mutationFn: (input: StationUpdateInput) =>
      stationsService.update(id, input),
    onSuccess: invalidate,
  })
}

export function useActivateStation() {
  const invalidate = useInvalidateStations()
  return useMutation({
    mutationFn: (id: string) => stationsService.activate(id),
    onSuccess: invalidate,
  })
}

export function useDeactivateStation() {
  const invalidate = useInvalidateStations()
  return useMutation({
    mutationFn: (id: string) => stationsService.deactivate(id),
    onSuccess: invalidate,
  })
}

export function useDeleteStation() {
  const invalidate = useInvalidateStations()
  return useMutation({
    mutationFn: (id: string) => stationsService.remove(id),
    onSuccess: invalidate,
  })
}
