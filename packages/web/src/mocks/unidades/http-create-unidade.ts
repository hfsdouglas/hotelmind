// MOCK: replace by POST /unidades
import type { Unidade, UnidadeInput } from '@hotelmind/contracts'
import { delay } from '../delay'
import { unidades, validar_unidade } from './data'

export async function createUnidade(input: UnidadeInput): Promise<Unidade> {
  await delay()
  validar_unidade(input)
  const unidade: Unidade = { id: crypto.randomUUID(), ...input }
  unidades.push(unidade)
  return structuredClone(unidade)
}
