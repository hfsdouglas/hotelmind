/** Ambiente da SEFAZ: 1 = produção, 2 = homologação. */
export type NFCeAmbiente = 1 | 2

export interface NFCe {
  id: string
  emitente_id: string
  ambiente: NFCeAmbiente
  serie: number
  numero: number
}

/** Resultado da emissão, enviado na fila `nfce.returned` (sem motivo nem XML). */
export interface NFCeRetorno {
  id: string
  emitente_id: string
  /** Mensagem salva com o resultado, para consultar motivo e XML. */
  mensagem_id: string
  status: 'pendente' | 'rejeitada' | 'autorizada' | 'denegada'
}

/** Nota autorizada pela SEFAZ, enviada na fila `nfce.authorized`. */
export interface NFCeAutorizada {
  id: string
  emitente_id: string
  /** Mensagem salva com o resultado, para consultar motivo e XML. */
  mensagem_id: string
}
