// MOCK: replace by POST /pdv/comandas/:id/impressoes
import type { PdvTipoImpressao } from '@/types/pdv'
import { delay } from '../delay'
import { comandas } from './data'

export interface PrintComandaInput {
  comanda_id: string
  tipo: PdvTipoImpressao
}

export async function printComanda(input: PrintComandaInput): Promise<void> {
  await delay()
  const comanda = comandas.get(input.comanda_id)
  if (!comanda) throw new Error('Comanda não encontrada.')
  if (input.tipo === 'nfce' && comanda.nfce.status !== 'autorizada')
    throw new Error('NFC-e indisponível para impressão.')
}
