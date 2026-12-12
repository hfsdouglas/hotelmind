// MOCK: replace by POST /pdv/comandas/:id/nfce/reenviar
import type { PdvComanda } from '@/types/pdv'
import { delay } from '../delay'
import { comandas } from './data'
import { emitir_nfce } from './nfce'

export async function resendNfce(comanda_id: string): Promise<PdvComanda> {
  await delay(500, 800)
  const comanda = comandas.get(comanda_id)
  if (!comanda) throw new Error('Comanda não encontrada.')
  if (comanda.nfce.status === 'autorizada')
    throw new Error('A NFC-e já foi autorizada.')
  emitir_nfce(comanda)
  return structuredClone(comanda)
}
