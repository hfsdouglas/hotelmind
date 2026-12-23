// MOCK: replace by DELETE /unidades/:id
import { delay } from '../delay'
import { produtos } from '../produtos/data'
import { unidades } from './data'

export async function deleteUnidade(id: string): Promise<void> {
  await delay()
  if (produtos.some(p => p.unidade_id === id)) {
    throw new Error('Unidade em uso por produtos; não pode ser excluída.')
  }
  const indice = unidades.findIndex(item => item.id === id)
  if (indice < 0) throw new Error('Unidade não encontrada.')
  unidades.splice(indice, 1)
}
