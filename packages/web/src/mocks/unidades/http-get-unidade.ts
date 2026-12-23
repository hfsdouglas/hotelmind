// MOCK: replace by GET /unidades/:id
import type { Unidade } from '@hotelmind/contracts'
import { delay } from '../delay'
import { unidades } from './data'

export async function getUnidade(id: string): Promise<Unidade> {
  await delay()
  const unidade = unidades.find(item => item.id === id)
  if (!unidade) throw new Error('Unidade não encontrada.')
  return structuredClone(unidade)
}
