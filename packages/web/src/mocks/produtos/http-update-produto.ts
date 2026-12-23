// MOCK: replace by PUT /produtos/:id
import type { Produto, ProdutoInput } from '@hotelmind/contracts'
import { delay } from '../delay'
import { calcular_custo } from './calcular-custo'
import { calcular_preco } from './calcular-preco'
import { produtos, validar_sku_livre } from './data'

export async function updateProduto(
  id: string,
  input: ProdutoInput
): Promise<Produto> {
  await delay()
  const indice = produtos.findIndex(p => p.id === id)
  if (indice < 0) throw new Error('Produto não encontrado.')
  validar_sku_livre(input.sku, id)
  const custo_final = calcular_custo(input).custo_final
  const { preco_venda, markup } = calcular_preco(input)
  produtos[indice] = { id, ...input, custo_final, preco_venda, markup }
  return structuredClone(produtos[indice])
}
