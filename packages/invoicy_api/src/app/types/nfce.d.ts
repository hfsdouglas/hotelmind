// Tipos
import type { NFCeEmitente } from '@/app/types/emitente'
import type { NFCePagamento } from '@/app/types/formaspagamento'
import type { NFCeIBSCBS } from '@/app/types/ibscbs'
import type { NFCeICMS } from '@/app/types/icms'
import type { NFCeAtendimentoEntrada } from '@/app/types/outros'
import type { NFCePISCOFINS } from '@/app/types/piscofins'

export interface NFCeItem {
  codigo: string
  gtin: string
  descricao: string
  ncm: string
  cest?: string
  codigo_beneficio?: string
  cfop: string
  unidade: string
  quantidade: number
  valor_unitario: number
  gtin_tributavel: string
  unidade_tributavel: string
  quantidade_tributavel: number
  valor_unitario_tributavel: number
  compoe_total: 0 | 1
  frete?: number
  seguro?: number
  desconto?: number
  outras_despesas?: number
  icms: NFCeICMS
  pis?: NFCePISCOFINS
  cofins?: NFCePISCOFINS
  ibscbs?: NFCeIBSCBS
}

export interface NFCeDados {
  emitente: NFCeEmitente
  serie: number
  numero: number
  codigo_numerico: string
  data_emissao: Date
  itens: NFCeItem[]
  pagamentos: NFCePagamento[]
  informacoes_complementares?: string
}

export type NFCeData = NFCeAtendimentoEntrada & NFCeDados

export interface NFCeXML {
  chave: string
  xml: string
  url_qrcode: string
  url_consulta: string
}

export interface NFCeProtocolo {
  numero: string
  data_autorizacao: Date
}
