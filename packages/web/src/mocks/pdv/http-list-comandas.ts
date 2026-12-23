// MOCK: replace by GET /pdv/comandas
import type { PaginatedResponse } from '@hotelmind/contracts'
import { normalizeSearchTerm } from '@hotelmind/ui'
import type { PdvComanda, PdvComandaStatus } from '@/types/pdv'
import { delay } from '../delay'
import { paginar } from '../paginar'
import { comandas } from './data'

export interface ListComandasParams {
  pagina?: number
  limite?: number
  busca?: string
  /** Período de abertura (`AAAA-MM-DD`, inclusivo); vazio não limita. */
  data_inicio?: string
  data_fim?: string
  status?: PdvComandaStatus | 'todas'
  ordenar_por?: string
  direcao?: 'asc' | 'desc'
}

const ORDENACAO: Record<string, (c: PdvComanda) => string | number> = {
  numero: c => c.numero,
  mesa_identificacao: c => c.mesa_identificacao ?? '',
  aberta_em: c => c.aberta_em,
  total: c => c.conta.total,
}

function texto_pesquisavel(comanda: PdvComanda): string {
  const partes = [
    comanda.numero,
    comanda.estacao_descricao,
    comanda.mesa_identificacao,
    comanda.hospede?.nome,
    comanda.hospede?.quarto,
    comanda.operador.nome,
  ]
  return normalizeSearchTerm(partes.filter(Boolean).join(' '))
}

function atende_filtros(
  comanda: PdvComanda,
  params: ListComandasParams
): boolean {
  const { data_inicio, data_fim, status } = params
  const abertura = new Date(comanda.aberta_em).toLocaleDateString('en-CA')
  if (data_inicio && abertura < data_inicio) return false
  if (data_fim && abertura > data_fim) return false
  if (status && status !== 'todas') return comanda.status === status
  return true
}

export async function listComandas(
  params: ListComandasParams = {}
): Promise<PaginatedResponse<PdvComanda>> {
  await delay()
  const termo = normalizeSearchTerm(params.busca ?? '')
  const valor_de =
    ORDENACAO[params.ordenar_por ?? 'aberta_em'] ?? ORDENACAO.aberta_em
  const sentido = params.direcao === 'asc' ? 1 : -1

  const encontradas = [...comandas.values()]
    .filter(comanda => atende_filtros(comanda, params))
    .filter(comanda => texto_pesquisavel(comanda).includes(termo))
    .sort((a, b) => {
      const va = valor_de(a)
      const vb = valor_de(b)
      if (va === vb) return 0
      return va > vb ? sentido : -sentido
    })

  return structuredClone(paginar(encontradas, params.pagina, params.limite))
}
