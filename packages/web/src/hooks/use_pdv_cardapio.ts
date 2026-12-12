import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listItensCardapio } from '@/mocks/pdv/http-list-itens-cardapio'
import { PDV_QUERY_KEY } from './use_pdv_estacoes'

/** Menu of a station, filtered by search term and category. */
export function usePdvCardapio(
  estacao_id: string | undefined,
  busca: string,
  categoria: string | undefined
) {
  return useQuery({
    queryKey: [PDV_QUERY_KEY, 'cardapio', estacao_id, busca, categoria],
    queryFn: () =>
      listItensCardapio({
        estacao_id: estacao_id as string,
        busca,
        categoria,
        limite: 250,
      }),
    select: pagina => pagina.data,
    enabled: Boolean(estacao_id),
    placeholderData: keepPreviousData,
  })
}
