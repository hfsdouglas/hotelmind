// MOCK: replace by POST /produtos/calcular_preco
import type { ProdutoPreco, ProdutoPrecoInput } from '@hotelmind/contracts'
import { delay } from '../delay'
import { calcular_preco } from './calcular-preco'

export async function calculatePreco(
  input: ProdutoPrecoInput
): Promise<ProdutoPreco> {
  await delay()
  return calcular_preco(input)
}
