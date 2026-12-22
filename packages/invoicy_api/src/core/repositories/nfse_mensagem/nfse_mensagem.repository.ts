import type { TipoMensagemNfseType } from '@/core/entities/nfse_mensagem'

export interface NfseMensagemRequest {
  nfse_id: string
  tipo: TipoMensagemNfseType
  codigo?: string | null
  descricao?: string | null
  retorno?: string | null
}

export interface NfseMensagemResponse {
  id: string
  nfse_id: string
  tipo: TipoMensagemNfseType
  codigo: string | null
  descricao: string | null
  retorno: string | null
  created_at: Date
  updated_at: Date
}

export interface NfseMensagemRepository {
  find_by_id(id: string, nfse_id: string): Promise<NfseMensagemResponse | null>
  find_by_nfse_id(
    nfse_id: string,
    emitente_id: string
  ): Promise<NfseMensagemResponse[]>
  create(data: NfseMensagemRequest): Promise<NfseMensagemResponse>
}
