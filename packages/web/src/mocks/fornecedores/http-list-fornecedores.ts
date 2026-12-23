// MOCK: replace by GET /fornecedores
import type { Fornecedor, PaginatedResponse } from '@hotelmind/contracts'
import { normalizeSearchTerm } from '@hotelmind/ui'
import { delay } from '../delay'
import { paginar } from '../paginar'
import { fornecedores } from './data'

export interface ListFornecedoresParams {
  pagina?: number
  limite?: number
  busca?: string
  direcao?: 'asc' | 'desc'
}

export async function listFornecedores(
  params: ListFornecedoresParams = {}
): Promise<PaginatedResponse<Fornecedor>> {
  await delay()
  const termo = normalizeSearchTerm(params.busca ?? '')
  const sentido = params.direcao === 'desc' ? -1 : 1

  const encontrados = fornecedores
    .filter(item =>
      normalizeSearchTerm(`${item.nome} ${item.cnpj}`).includes(termo)
    )
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') * sentido)

  return structuredClone(paginar(encontrados, params.pagina, params.limite))
}
