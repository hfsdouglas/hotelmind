// MOCK: replace by GET /unidades
import type { PaginatedResponse, Unidade } from '@hotelmind/contracts'
import { normalizeSearchTerm } from '@hotelmind/ui'
import { delay } from '../delay'
import { paginar } from '../paginar'
import { unidades } from './data'

export interface ListUnidadesParams {
  pagina?: number
  limite?: number
  busca?: string
  direcao?: 'asc' | 'desc'
}

export async function listUnidades(
  params: ListUnidadesParams = {}
): Promise<PaginatedResponse<Unidade>> {
  await delay()
  const termo = normalizeSearchTerm(params.busca ?? '')
  const sentido = params.direcao === 'desc' ? -1 : 1

  const encontrados = unidades
    .filter(item =>
      normalizeSearchTerm(`${item.sigla} ${item.nome}`).includes(termo)
    )
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') * sentido)

  return structuredClone(paginar(encontrados, params.pagina, params.limite))
}
