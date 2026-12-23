// MOCK: replace by GET /fornecedores/:id
import type { Fornecedor } from '@hotelmind/contracts'
import { delay } from '../delay'
import { fornecedores } from './data'

export async function getFornecedor(id: string): Promise<Fornecedor> {
  await delay()
  const fornecedor = fornecedores.find(item => item.id === id)
  if (!fornecedor) throw new Error('Fornecedor não encontrado.')
  return structuredClone(fornecedor)
}
