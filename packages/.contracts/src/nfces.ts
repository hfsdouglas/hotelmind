/** Ambiente da SEFAZ: 1 = produção, 2 = homologação. */
export type NFCeAmbiente = 1 | 2

export interface NFCe {
  id: string
  emitente_id: string
  ambiente: NFCeAmbiente
  serie: number
  numero: number
}
