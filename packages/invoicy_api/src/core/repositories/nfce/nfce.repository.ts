import type { AmbienteType } from '@/core/entities/emitente'
import type {
  DestinatarioType,
  IndicadorPresencaType,
  IntermediacaoType,
  NfceItemType,
  PagamentoType,
  StatusNfceType,
  TransporteType,
} from '@/core/entities/nfce'

export interface NfceRequest {
  emitente_id: string
  status?: StatusNfceType
  ambiente: AmbienteType
  serie: number
  numero: number
  chave?: string | null
  data_emissao: Date
  indicador_presenca: IndicadorPresencaType
  destinatario?: DestinatarioType | null
  transporte?: TransporteType | null
  intermediacao?: IntermediacaoType | null
  itens: NfceItemType[]
  pagamentos: PagamentoType[]
  informacoes_complementares?: string | null
  protocolo?: string | null
  data_autorizacao?: Date | null
  xml?: string | null
}

export interface NfceResponse {
  id: string
  emitente_id: string
  status: StatusNfceType
  ambiente: AmbienteType
  serie: number
  numero: number
  chave: string | null
  codigo_numerico: string
  data_emissao: Date
  indicador_presenca: IndicadorPresencaType
  destinatario: DestinatarioType | null
  transporte: TransporteType | null
  intermediacao: IntermediacaoType | null
  itens: (Required<NfceItemType> & { id: string; numero_item: number })[]
  pagamentos: PagamentoType[]
  informacoes_complementares: string | null
  protocolo: string | null
  data_autorizacao: Date | null
  xml: string | null
  created_at: Date
  updated_at: Date
}

export interface NfceRepository {
  find_by_id(id: string, emitente_id?: string): Promise<NfceResponse | null>
  create(
    data: NfceRequest & Pick<NfceResponse, 'codigo_numerico'>
  ): Promise<NfceResponse>
  update(
    id: string,
    emitente_id: string,
    data: Partial<Omit<NfceRequest, 'emitente_id' | 'itens'>>
  ): Promise<NfceResponse>
}
