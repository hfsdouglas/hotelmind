// MOCK: replace by GET /produtos
import type { PaginatedResponse, Produto } from '@hotelmind/contracts'
import { normalizeSearchTerm } from '@hotelmind/ui'
import { delay } from '../delay'
import { paginar } from '../paginar'
import { produtos } from './data'

export interface ListProdutosParams {
  pagina?: number
  limite?: number
  busca?: string
  ordenar_por?: string
  direcao?: 'asc' | 'desc'
}

const ORDENACAO: Record<string, (p: Produto) => string | number> = {
  sku: p => p.sku,
  nome: p => p.nome,
  custo_final: p => p.custo_final,
}

export async function listProdutos(
  params: ListProdutosParams = {}
): Promise<PaginatedResponse<Produto>> {
  await delay()
  const termo = normalizeSearchTerm(params.busca ?? '')
  const valor_de = ORDENACAO[params.ordenar_por ?? 'nome'] ?? ORDENACAO.nome
  const sentido = params.direcao === 'desc' ? -1 : 1

  const encontrados = produtos
    .filter(p => normalizeSearchTerm(`${p.sku} ${p.nome}`).includes(termo))
    .sort((a, b) => {
      const va = valor_de(a)
      const vb = valor_de(b)
      if (va === vb) return 0
      return va > vb ? sentido : -sentido
    })

  return structuredClone(paginar(encontrados, params.pagina, params.limite))
}
