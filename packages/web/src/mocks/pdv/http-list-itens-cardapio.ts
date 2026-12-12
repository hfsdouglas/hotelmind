// MOCK: replace by GET /pdv/estacoes/:id/cardapio
import type { PaginatedResponse } from '@hotelmind/contracts'
import { normalizeSearchTerm } from '@hotelmind/ui'
import type { PdvItemCardapio } from '@/types/pdv'
import { delay } from '../delay'
import { paginar } from '../paginar'
import { cardapio } from './data'

export interface ListItensCardapioParams {
  estacao_id: string
  busca?: string
  categoria?: string
  pagina?: number
  limite?: number
}

export async function listItensCardapio(
  params: ListItensCardapioParams
): Promise<PaginatedResponse<PdvItemCardapio>> {
  await delay()
  const termo = normalizeSearchTerm(params.busca ?? '')
  const filtrados = cardapio.filter(
    item =>
      (!params.categoria || item.categoria === params.categoria) &&
      normalizeSearchTerm(`${item.nome} ${item.codigo}`).includes(termo)
  )
  return paginar(structuredClone(filtrados), params.pagina, params.limite)
}
