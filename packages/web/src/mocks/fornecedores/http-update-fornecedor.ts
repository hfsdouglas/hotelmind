// MOCK: replace by PUT /fornecedores/:id
import type { Fornecedor, FornecedorInput } from '@hotelmind/contracts'
import { delay } from '../delay'
import { fornecedores, validar_fornecedor } from './data'

export async function updateFornecedor(
  id: string,
  input: FornecedorInput
): Promise<Fornecedor> {
  await delay()
  const indice = fornecedores.findIndex(item => item.id === id)
  if (indice < 0) throw new Error('Fornecedor não encontrado.')
  validar_fornecedor(input, id)
  fornecedores[indice] = { id, ...input }
  return structuredClone(fornecedores[indice])
}
