import type { NFCeDestinatario, NFCeEndereco } from '@/app/types/destinatario'
import type { NFCeTransportador } from '@/app/types/transportador'

/** Intermediador da venda (marketplace, plataforma de delivery). */
export type NFCeIntermediacao =
  | { indicador: 0 }
  | { indicador: 1; cnpj: string; identificador: string }

/** Venda no balcão ou entrega em domicílio (tag indPres). */
export type NFCeAtendimento =
  | { indicador_presenca: 1; destinatario?: NFCeDestinatario }
  | {
      indicador_presenca: 4
      /** Na entrega, o destinatário e o endereço são obrigatórios. */
      destinatario: NFCeDestinatario & { endereco: NFCeEndereco }
      transporte: {
        /** Modalidade do frete (tag modFrete). */
        modalidade: 0 | 1 | 2 | 3 | 4 | 9
        transportador: NFCeTransportador
      }
      intermediacao: NFCeIntermediacao
    }

/** Atendimento como é gravado, antes de a classe conferir os dados. */
export interface NFCeAtendimentoEntrada {
  indicador_presenca: 1 | 4
  destinatario?: (NFCeDestinatario & { endereco?: NFCeEndereco }) | null
  transporte?:
    | Extract<NFCeAtendimento, { indicador_presenca: 4 }>['transporte']
    | null
  intermediacao?: NFCeIntermediacao | null
}
