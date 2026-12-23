// MOCK: replace by PUT /categorias/:id
import type {
  CategoriaProduto,
  CategoriaProdutoInput,
} from '@hotelmind/contracts'
import { delay } from '../delay'
import { categorias_produtos, validar_categoria } from './data'

export async function updateCategoriaProduto(
  id: string,
  input: CategoriaProdutoInput
): Promise<CategoriaProduto> {
  await delay()
  const indice = categorias_produtos.findIndex(item => item.id === id)
  if (indice < 0) throw new Error('Categoria não encontrada.')
  validar_categoria(input, id)
  categorias_produtos[indice] = { id, ...input }
  return structuredClone(categorias_produtos[indice])
}
