// MOCK: replace by DELETE /categorias/:id
import { delay } from '../delay'
import { produtos } from '../produtos/data'
import { categorias_produtos } from './data'

export async function deleteCategoriaProduto(id: string): Promise<void> {
  await delay()
  if (produtos.some(p => p.categoria_id === id)) {
    throw new Error('Categoria em uso por produtos; não pode ser excluída.')
  }
  const indice = categorias_produtos.findIndex(item => item.id === id)
  if (indice < 0) throw new Error('Categoria não encontrada.')
  categorias_produtos.splice(indice, 1)
}
