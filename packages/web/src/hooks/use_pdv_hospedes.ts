import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listHospedes } from '@/mocks/pdv/http-list-hospedes'
import { listHospedesQuarto } from '@/mocks/pdv/http-list-hospedes-quarto'
import { PDV_QUERY_KEY } from './use_pdv_estacoes'

/** Hosted guests searchable by name, room or reservation (`GET /pdv/hospedes`). */
export function usePdvHospedes(busca: string) {
  return useQuery({
    queryKey: [PDV_QUERY_KEY, 'hospedes', busca],
    queryFn: () => listHospedes({ busca, limite: 50 }),
    select: pagina => pagina.data,
    placeholderData: keepPreviousData,
  })
}

/** Everyone staying in a room, with dietary restrictions. */
export function usePdvHospedesQuarto(quarto: string | undefined) {
  return useQuery({
    queryKey: [PDV_QUERY_KEY, 'hospedes_quarto', quarto],
    queryFn: () => listHospedesQuarto(quarto as string),
    select: pagina => pagina.data,
    enabled: Boolean(quarto),
  })
}
