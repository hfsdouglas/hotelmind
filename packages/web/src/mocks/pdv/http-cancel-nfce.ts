// MOCK: replace by POST /pdv/comandas/:id/nfce/cancelar
import type { PdvComanda } from '@/types/pdv'
import { delay } from '../delay'
import { comandas } from './data'
import { registrar_cancelamento_nfce } from './nfce'

export async function cancelNfce(comanda_id: string): Promise<PdvComanda> {
  await delay(500, 800)
  const comanda = comandas.get(comanda_id)
  if (!comanda) throw new Error('Comanda não encontrada.')
  if (comanda.nfce.status !== 'autorizada')
    throw new Error('Só é possível cancelar uma NFC-e autorizada.')
  registrar_cancelamento_nfce(comanda)
  return structuredClone(comanda)
}
