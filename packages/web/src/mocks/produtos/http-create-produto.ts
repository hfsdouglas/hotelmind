// MOCK: replace by POST /produtos
import type { Produto, ProdutoInput } from '@hotelmind/contracts'
import { delay } from '../delay'
import { calcular_custo } from './calcular-custo'
import { calcular_preco } from './calcular-preco'
import { produtos, validar_sku_livre } from './data'

export async function createProduto(input: ProdutoInput): Promise<Produto> {
  await delay()
  validar_sku_livre(input.sku)
  const { preco_venda, markup } = calcular_preco(input)
  const produto: Produto = {
    id: crypto.randomUUID(),
    ...input,
    custo_final: calcular_custo(input).custo_final,
    preco_venda,
    markup,
  }
  produtos.push(produto)
  return structuredClone(produto)
}
