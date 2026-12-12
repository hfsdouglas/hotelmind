import { useQuery } from '@tanstack/react-query'
import { getEstacao } from '@/mocks/pdv/http-get-estacao'
import { listEstacoes } from '@/mocks/pdv/http-list-estacoes'

export const PDV_QUERY_KEY = 'pdv'

/** Stations available to the POS (`GET /pdv/estacoes`). */
export function usePdvEstacoes() {
  return useQuery({
    queryKey: [PDV_QUERY_KEY, 'estacoes'],
    queryFn: () => listEstacoes({ limite: 250 }),
    select: pagina => pagina.data,
    staleTime: 60_000,
  })
}

/** One station with its tables and their status (`GET /pdv/estacoes/:id`). */
export function usePdvEstacao(id: string | undefined) {
  return useQuery({
    queryKey: [PDV_QUERY_KEY, 'estacao', id],
    queryFn: () => getEstacao(id as string),
    enabled: Boolean(id),
    retry: false,
  })
}
