// MOCK: replace by GET /produtos/:id/fornecedores
import type { ProdutoFornecedor } from '@hotelmind/contracts'
import { delay } from '../delay'
import { fornecedores } from '../fornecedores/data'
import { compras } from './compras'

export async function listFornecedores(
  produto_id: string
): Promise<ProdutoFornecedor[]> {
  await delay()
  const do_produto = compras.filter(c => c.produto_id === produto_id)

  return do_produto.map(compra => {
    const { produto_id: _produto_id, fornecedor_id, ...dados } = compra
    const fornecedor = fornecedores.find(f => f.id === fornecedor_id)

    return {
      id: fornecedor_id,
      nome: fornecedor?.nome ?? '',
      ...dados,
    }
  })
}
