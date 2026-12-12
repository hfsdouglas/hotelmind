// MOCK: replace by PATCH /pdv/comandas/:id
import type { PdvComanda } from '@/types/pdv'
import { delay } from '../delay'
import { comandas, operadores } from './data'

export interface UpdateComandaInput {
  comanda_id: string
  observacoes?: string
  operador_id?: string
}

export async function updateComanda(
  input: UpdateComandaInput
): Promise<PdvComanda> {
  await delay()
  const comanda = comandas.get(input.comanda_id)
  if (!comanda) throw new Error('Comanda não encontrada.')
  if (input.observacoes !== undefined) comanda.observacoes = input.observacoes
  if (input.operador_id) {
    const operador = operadores.find(o => o.id === input.operador_id)
    if (operador) comanda.operador = operador
  }
  return structuredClone(comanda)
}
