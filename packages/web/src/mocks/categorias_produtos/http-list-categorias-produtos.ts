// MOCK: replace by GET /categorias
import type { CategoriaProduto, PaginatedResponse } from '@hotelmind/contracts'
import { normalizeSearchTerm } from '@hotelmind/ui'
import { delay } from '../delay'
import { paginar } from '../paginar'
import { categorias_produtos } from './data'

export interface ListCategoriasProdutosParams {
  pagina?: number
  limite?: number
  busca?: string
  direcao?: 'asc' | 'desc'
}

export async function listCategoriasProdutos(
  params: ListCategoriasProdutosParams = {}
): Promise<PaginatedResponse<CategoriaProduto>> {
  await delay()
  const termo = normalizeSearchTerm(params.busca ?? '')
  const sentido = params.direcao === 'desc' ? -1 : 1

  const encontrados = categorias_produtos
    .filter(item => normalizeSearchTerm(item.nome).includes(termo))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') * sentido)

  return structuredClone(paginar(encontrados, params.pagina, params.limite))
}
