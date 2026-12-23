// MOCK: replace by DELETE /fornecedores/:id
import { delay } from '../delay'
import { compras } from '../produtos/compras'
import { fornecedores } from './data'

export async function deleteFornecedor(id: string): Promise<void> {
  await delay()
  if (compras.some(c => c.fornecedor_id === id)) {
    throw new Error(
      'Fornecedor com compras registradas; não pode ser excluído.'
    )
  }
  const indice = fornecedores.findIndex(item => item.id === id)
  if (indice < 0) throw new Error('Fornecedor não encontrado.')
  fornecedores.splice(indice, 1)
}
