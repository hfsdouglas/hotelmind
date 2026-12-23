// MOCK: replace by GET /categorias/:id
import type { CategoriaProduto } from '@hotelmind/contracts'
import { delay } from '../delay'
import { categorias_produtos } from './data'

export async function getCategoriaProduto(
  id: string
): Promise<CategoriaProduto> {
  await delay()
  const categoria = categorias_produtos.find(item => item.id === id)
  if (!categoria) throw new Error('Categoria não encontrada.')
  return structuredClone(categoria)
}
