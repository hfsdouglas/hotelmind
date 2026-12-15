// Tipos
import type { UF } from '@/app/types/uf'

/** Campos que compõem a chave de acesso (MOC 7.0, item 2.2.6). */
export interface ChaveAcessoData {
  uf: UF
  data_emissao: Date
  cnpj: string
  /** 55 = NF-e, 65 = NFC-e. */
  modelo: '55' | '65'
  serie: number
  numero: number
  /** Tag tpEmis: 1 = emissão normal. */
  tipo_emissao: '1' | '2' | '4' | '5' | '6' | '7' | '9'
  /** cNF: 8 dígitos. */
  codigo_numerico: string
}
