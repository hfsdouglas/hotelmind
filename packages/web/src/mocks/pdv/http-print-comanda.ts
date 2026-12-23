// MOCK: replace by GET /pdv/comandas/:id/impressoes/:tipo
import type { PdvComanda, PdvImpressao, PdvTipoImpressao } from '@/types/pdv'
import { delay } from '../delay'
import { cupom_cozinha, cupom_extrato, cupom_nfce } from './cupom-layouts'
import { comandas } from './data'
import { gerar_pdf_cupom } from './pdf-cupom'

export interface PrintComandaInput {
  comanda_id: string
  tipo: PdvTipoImpressao
}

function gerar_arquivo(comanda: PdvComanda, tipo: PdvTipoImpressao): string {
  if (tipo === 'cozinha') return gerar_pdf_cupom(cupom_cozinha(comanda))
  if (tipo === 'extrato') return gerar_pdf_cupom(cupom_extrato(comanda))
  // o documento fiscal usa letra menor
  return gerar_pdf_cupom(cupom_nfce(comanda), 7)
}

export async function printComanda(
  input: PrintComandaInput
): Promise<PdvImpressao> {
  await delay()
  const comanda = comandas.get(input.comanda_id)
  if (!comanda) throw new Error('Comanda não encontrada.')
  if (input.tipo === 'nfce' && comanda.nfce.status !== 'autorizada')
    throw new Error('NFC-e indisponível para impressão.')
  return { arquivo_base64: gerar_arquivo(comanda, input.tipo) }
}
