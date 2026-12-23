// MOCK: replace by GET /produtos/:id
import type { Produto } from '@hotelmind/contracts'
import { delay } from '../delay'
import { produtos } from './data'

export async function getProduto(id: string): Promise<Produto> {
  await delay()
  const produto = produtos.find(p => p.id === id)
  if (!produto) throw new Error('Produto não encontrado.')
  return structuredClone(produto)
}
