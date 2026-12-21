import type { TipoMensagemNfceType } from '@/core/entities/nfce_mensagem'

export interface NfceMensagemRequest {
  nfce_id: string
  tipo: TipoMensagemNfceType
  codigo_status?: number | null
  motivo?: string | null
  xml_retorno?: string | null
}

export interface NfceMensagemResponse {
  id: string
  nfce_id: string
  tipo: TipoMensagemNfceType
  codigo_status: number | null
  motivo: string | null
  xml_retorno: string | null
  created_at: Date
  updated_at: Date
}

export interface NfceMensagemRepository {
  find_by_id(id: string, nfce_id: string): Promise<NfceMensagemResponse | null>
  /** Mensagens da nota, da mais antiga para a mais recente. */
  find_by_nfce_id(
    nfce_id: string,
    emitente_id: string
  ): Promise<NfceMensagemResponse[]>
  create(data: NfceMensagemRequest): Promise<NfceMensagemResponse>
}
