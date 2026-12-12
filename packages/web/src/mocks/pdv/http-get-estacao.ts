// MOCK: replace by GET /pdv/estacoes/:id
import type { PdvEstacao } from '@/types/pdv'
import { delay } from '../delay'
import { estacoes, sincronizar_mesas } from './data'

export async function getEstacao(id: string): Promise<PdvEstacao> {
  await delay()
  sincronizar_mesas()
  const estacao = estacoes.find(e => e.id === id)
  if (!estacao) throw new Error('Estação não encontrada.')
  return structuredClone(estacao)
}
