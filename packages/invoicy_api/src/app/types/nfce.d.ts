// Tipos
import type { UF } from '@/app/types/uf'
import type { EmitenteResponse } from '@/core/repositories/emitente/emitente.repository'

/** Origem da mercadoria (tag orig). */
export type NFCeOrigem = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

/** Modalidade de determinação da base de cálculo do ICMS (tag modBC). */
export type NFCeModalidadeBC = 0 | 1 | 2 | 3

/** Grupos de ICMS aceitos na NFC-e (regras N12-30 e N12a-20). */
export type NFCeICMS =
  | {
      cst: '00'
      origem: NFCeOrigem
      modalidade_bc: NFCeModalidadeBC
      base_calculo: number
      aliquota: number
      valor: number
    }
  | {
      cst: '20'
      origem: NFCeOrigem
      modalidade_bc: NFCeModalidadeBC
      reducao_bc: number
      base_calculo: number
      aliquota: number
      valor: number
    }
  | { cst: '40' | '41' | '60'; origem: NFCeOrigem }
  | { csosn: '102' | '103' | '300' | '400'; origem: NFCeOrigem }
  | {
      csosn: '500'
      origem: NFCeOrigem
      /** ICMS ST retido anteriormente (campos N26, N26a e N27). */
      st_retido?: { base_calculo: number; aliquota: number; valor: number }
      /** ICMS efetivo (grupo N33), exigido a critério da UF (N12a-60). */
      efetivo?: {
        reducao_bc: number
        base_calculo: number
        aliquota: number
        valor: number
      }
    }
  | {
      csosn: '900'
      origem: NFCeOrigem
      modalidade_bc: NFCeModalidadeBC
      base_calculo: number
      aliquota: number
      valor: number
    }

// CST do PIS e da COFINS: 01 e 02 por alíquota, 04 a 09 não tributado e 49 a 99
// outras operações. O CST 03 (por quantidade) não é suportado.
type CstPisCofinsAliquota = '01' | '02'
type CstPisCofinsNaoTributado = '04' | '05' | '06' | '07' | '08' | '09'
type CstPisCofinsOutros =
  | '49'
  | '50'
  | '51'
  | '52'
  | '53'
  | '54'
  | '55'
  | '56'
  | '60'
  | '61'
  | '62'
  | '63'
  | '64'
  | '65'
  | '66'
  | '67'
  | '70'
  | '71'
  | '72'
  | '73'
  | '74'
  | '75'
  | '98'
  | '99'

export type NFCePISCOFINS =
  | { cst: CstPisCofinsNaoTributado }
  | {
      cst: CstPisCofinsAliquota | CstPisCofinsOutros
      base_calculo: number
      aliquota: number
      valor: number
    }

export interface NFCeIBSCBS {
  cst: string
  classificacao: string
  base_calculo: number
  aliquota_ibs_uf: number
  valor_ibs_uf: number
  aliquota_ibs_mun: number
  valor_ibs_mun: number
  aliquota_cbs: number
  valor_cbs: number
}

export interface NFCeItem {
  codigo: string
  /** Código de barras, ou `SEM GTIN`. */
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
  /** 1 = o valor do item entra no total da nota (tag indTot). */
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

export type NFCeDestinatario = { nome?: string } & (
  | { cpf: string }
  | { cnpj: string }
  /** Comprador estrangeiro: passaporte ou outro documento. */
  | { id_estrangeiro: string }
)

export interface NFCeEndereco {
  logradouro: string
  numero: string
  complemento?: string
  bairro: string
  cmun: string
  cidade: string
  estado: UF
  cep?: string
  telefone?: string
}

export type NFCeTransportador = {
  nome?: string
  inscricao_estadual?: string
  endereco?: string
  cidade?: string
  estado?: UF
} & ({ cnpj: string } | { cpf: string })

/** Intermediador da venda (marketplace, plataforma de delivery). */
export type NFCeIntermediacao =
  | { indicador: 0 }
  | { indicador: 1; cnpj: string; identificador: string }

/** Meios de pagamento (tag tPag). */
export type NFCeFormaPagamento =
  | '01' // Dinheiro
  | '02' // Cheque
  | '03' // Cartão de crédito
  | '04' // Cartão de débito
  | '05' // Crédito loja
  | '10' // Vale alimentação
  | '11' // Vale refeição
  | '12' // Vale presente
  | '13' // Vale combustível
  | '15' // Boleto bancário
  | '16' // Depósito bancário
  | '17' // PIX
  | '18' // Transferência bancária, carteira digital
  | '19' // Programa de fidelidade, cashback, crédito virtual
  | '90' // Sem pagamento
  | '99' // Outros

/** Bandeira do cartão (tag tBand). */
export type NFCeBandeira =
  | '01' // Visa
  | '02' // Mastercard
  | '03' // American Express
  | '04' // Sorocred
  | '05' // Diners Club
  | '06' // Elo
  | '07' // Hipercard
  | '08' // Aura
  | '09' // Cabal
  | '99' // Outros

export interface NFCePagamento {
  /** 0 = à vista, 1 = a prazo (tag indPag). */
  indicador?: 0 | 1
  forma: NFCeFormaPagamento
  valor: number
  /** Obrigatório para cartão de crédito, débito e PIX. */
  cartao?: {
    /** 1 = integrado ao sistema (TEF), 2 = não integrado (POS). */
    tipo_integracao: 1 | 2
    cnpj?: string
    bandeira?: NFCeBandeira
    autorizacao?: string
  }
}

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

export type NFCeData = NFCeAtendimento & {
  emitente: EmitenteResponse
  serie: number
  numero: number
  /**
   * cNF: 8 dígitos aleatórios que compõem a chave de acesso. Não pode repetir
   * um só dígito nem ser uma sequência ou o número da nota (regra B03-10).
   */
  codigo_numerico: string
  data_emissao: Date
  natureza_operacao: string
  /** Código IBGE (7 dígitos) do município do fato gerador. */
  municipio_fato_gerador: string
  /** 4 = DANFE NFC-e, 5 = DANFE só em mensagem eletrônica (tag tpImp). */
  formato_danfe: 4 | 5
  versao_aplicativo: string
  itens: NFCeItem[]
  pagamentos: NFCePagamento[]
  informacoes_complementares?: string
}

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
