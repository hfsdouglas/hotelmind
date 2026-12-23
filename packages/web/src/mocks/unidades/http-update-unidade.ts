// MOCK: replace by PUT /unidades/:id
import type { Unidade, UnidadeInput } from '@hotelmind/contracts'
import { delay } from '../delay'
import { unidades, validar_unidade } from './data'

export async function updateUnidade(
  id: string,
  input: UnidadeInput
): Promise<Unidade> {
  await delay()
  const indice = unidades.findIndex(item => item.id === id)
  if (indice < 0) throw new Error('Unidade não encontrada.')
  validar_unidade(input, id)
  unidades[indice] = { id, ...input }
  return structuredClone(unidades[indice])
}
