// MOCK: replace by POST /pdv/comandas/:id/itens
import type { PdvComanda } from '@/types/pdv'
import { delay } from '../delay'
import {
  comandas,
  find_item_cardapio,
  montar_item,
  proximo_id_item,
  recalcular_conta,
} from './data'

export interface CreateComandaItemInput {
  comanda_id: string
  item_id: string
  quantidade?: number
  adicional_ids?: string[]
  observacao?: string
}

export async function createComandaItem(
  input: CreateComandaItemInput
): Promise<PdvComanda> {
  await delay()
  const comanda = comandas.get(input.comanda_id)
  if (!comanda) throw new Error('Comanda não encontrada.')
  if (comanda.status !== 'aberta') throw new Error('A comanda não está aberta.')
  const item = find_item_cardapio(input.item_id)
  if (!item) throw new Error('Item não encontrado.')
  const adicionais = item.adicionais.filter(a =>
    (input.adicional_ids ?? []).includes(a.id)
  )
  const observacao = input.observacao ?? ''
  const existente = comanda.itens.find(
    i =>
      i.item_id === item.id &&
      i.observacao === observacao &&
      i.adicionais.map(a => a.id).join() === adicionais.map(a => a.id).join()
  )
  if (existente) {
    const atualizado = montar_item(
      existente.id,
      item,
      existente.quantidade + (input.quantidade ?? 1),
      adicionais,
      observacao
    )
    Object.assign(existente, atualizado)
  } else {
    comanda.itens.push(
      montar_item(
        proximo_id_item(),
        item,
        input.quantidade ?? 1,
        adicionais,
        observacao
      )
    )
  }
  recalcular_conta(comanda)
  return structuredClone(comanda)
}
