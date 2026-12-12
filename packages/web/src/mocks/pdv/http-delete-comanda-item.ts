// MOCK: replace by DELETE /pdv/comandas/:id/itens/:item_id
import type { PdvComanda } from '@/types/pdv'
import { delay } from '../delay'
import { comandas, recalcular_conta } from './data'

export interface DeleteComandaItemInput {
  comanda_id: string
  comanda_item_id: string
}

export async function deleteComandaItem(
  input: DeleteComandaItemInput
): Promise<PdvComanda> {
  await delay()
  const comanda = comandas.get(input.comanda_id)
  if (!comanda) throw new Error('Comanda não encontrada.')
  if (comanda.status !== 'aberta') throw new Error('A comanda não está aberta.')
  comanda.itens = comanda.itens.filter(i => i.id !== input.comanda_item_id)
  recalcular_conta(comanda)
  return structuredClone(comanda)
}
