/** Ambiente da Sefin Nacional: 1 = produção, 2 = homologação. */
export type NFSeAmbiente = 1 | 2

export interface NFSe {
  id: string
  emitente_id: string
  tp_amb: NFSeAmbiente
  serie: number
  n_dps: number
}

/** Resultado da emissão, enviado na fila `nfse.returned` (sem motivo nem XML). */
export interface NFSeRetorno {
  id: string
  emitente_id: string
  /** Mensagem salva com o resultado, para consultar motivo e XML. */
  mensagem_id: string
  status: 'pendente' | 'rejeitada' | 'autorizada'
}

/** NFS-e autorizada pela Sefin Nacional, enviada na fila `nfse.authorized`. */
export interface NFSeAutorizada {
  id: string
  emitente_id: string
  /** Mensagem salva com o resultado, para consultar motivo e XML. */
  mensagem_id: string
}
