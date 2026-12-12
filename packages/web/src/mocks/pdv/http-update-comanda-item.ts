// MOCK: replace by PATCH /pdv/comandas/:id/itens/:item_id
import type { PdvComanda } from '@/types/pdv'
import { delay } from '../delay'
import {
  comandas,
  find_item_cardapio,
  montar_item,
  recalcular_conta,
} from './data'

export interface UpdateComandaItemInput {
  comanda_id: string
  comanda_item_id: string
  quantidade?: number
  adicional_ids?: string[]
  observacao?: string
}

export async function updateComandaItem(
  input: UpdateComandaItemInput
): Promise<PdvComanda> {
  await delay()
  const comanda = comandas.get(input.comanda_id)
  if (!comanda) throw new Error('Comanda não encontrada.')
  if (comanda.status !== 'aberta') throw new Error('A comanda não está aberta.')
  const atual = comanda.itens.find(i => i.id === input.comanda_item_id)
  if (!atual) throw new Error('Item da comanda não encontrado.')
  const item = find_item_cardapio(atual.item_id)
  if (!item) throw new Error('Item não encontrado.')
  const adicionais = input.adicional_ids
    ? item.adicionais.filter(a => input.adicional_ids?.includes(a.id))
    : atual.adicionais
  Object.assign(
    atual,
    montar_item(
      atual.id,
      item,
      input.quantidade ?? atual.quantidade,
      adicionais,
      input.observacao ?? atual.observacao
    )
  )
  recalcular_conta(comanda)
  return structuredClone(comanda)
}
