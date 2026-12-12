// MOCK: replace by POST /pdv/comandas/:id/finalizar
import type { PdvComanda } from '@/types/pdv'
import { delay } from '../delay'
import { comandas, sincronizar_mesas } from './data'
import { emitir_nfce } from './nfce'

export interface FinalizeComandaInput {
  comanda_id: string
  emitir_nfce: boolean
}

/** Closes the comanda; with `emitir_nfce` the NFC-e result is in `nfce`. */
export async function finalizeComanda(
  input: FinalizeComandaInput
): Promise<PdvComanda> {
  await delay(500, 800)
  const comanda = comandas.get(input.comanda_id)
  if (!comanda) throw new Error('Comanda não encontrada.')
  if (comanda.status !== 'aberta') throw new Error('A comanda não está aberta.')
  if (comanda.itens.length === 0)
    throw new Error('Lance ao menos um item antes de finalizar.')
  comanda.status = 'finalizada'
  if (input.emitir_nfce) emitir_nfce(comanda)
  sincronizar_mesas()
  return structuredClone(comanda)
}
