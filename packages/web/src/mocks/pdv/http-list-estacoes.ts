// MOCK: replace by GET /pdv/estacoes
import type { PaginatedResponse } from '@hotelmind/contracts'
import type { PdvEstacaoResumo } from '@/types/pdv'
import { delay } from '../delay'
import { paginar } from '../paginar'
import { estacoes } from './data'

export interface ListEstacoesParams {
  pagina?: number
  limite?: number
}

export async function listEstacoes(
  params: ListEstacoesParams = {}
): Promise<PaginatedResponse<PdvEstacaoResumo>> {
  await delay()
  const resumos = estacoes.map(({ id, descricao, total_mesas }) => ({
    id,
    descricao,
    total_mesas,
  }))
  return paginar(resumos, params.pagina, params.limite)
}
