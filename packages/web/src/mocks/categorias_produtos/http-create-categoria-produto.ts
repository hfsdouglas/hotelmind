// MOCK: replace by POST /categorias
import type {
  CategoriaProduto,
  CategoriaProdutoInput,
} from '@hotelmind/contracts'
import { delay } from '../delay'
import { categorias_produtos, validar_categoria } from './data'

export async function createCategoriaProduto(
  input: CategoriaProdutoInput
): Promise<CategoriaProduto> {
  await delay()
  validar_categoria(input)
  const categoria: CategoriaProduto = { id: crypto.randomUUID(), ...input }
  categorias_produtos.push(categoria)
  return structuredClone(categoria)
}
