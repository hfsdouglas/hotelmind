// MOCK: replace by POST /fornecedores
import type { Fornecedor, FornecedorInput } from '@hotelmind/contracts'
import { delay } from '../delay'
import { fornecedores, validar_fornecedor } from './data'

export async function createFornecedor(
  input: FornecedorInput
): Promise<Fornecedor> {
  await delay()
  validar_fornecedor(input)
  const fornecedor: Fornecedor = { id: crypto.randomUUID(), ...input }
  fornecedores.push(fornecedor)
  return structuredClone(fornecedor)
}
