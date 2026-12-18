import type { AmbienteType, UFType } from './emitente'

export type StatusNfceType =
  | 'salva'
  | 'pendente'
  | 'rejeitada'
  | 'autorizada'
  | 'denegada'
  | 'cancelada'
  | 'inutilizada'

export type IndicadorPresencaType = 1 | 4

export interface EnderecoType {
  logradouro: string
  numero: string
  complemento?: string
  bairro: string
  cmun: string
  cidade: string
  estado: UFType
  cep?: string
  telefone?: string
}

export type DestinatarioType = {
  nome?: string
  endereco?: EnderecoType
} & ({ cpf: string } | { cnpj: string } | { id_estrangeiro: string })

export type TransportadorType = {
  nome?: string
  inscricao_estadual?: string
  endereco?: string
  cidade?: string
  estado?: UFType
} & ({ cnpj: string } | { cpf: string })

export interface TransporteType {
  modalidade: 0 | 1 | 2 | 3 | 4 | 9
  transportador: TransportadorType
}

export type IntermediacaoType =
  | { indicador: 0 }
  | { indicador: 1; cnpj: string; identificador: string }

export type FormaPagamentoType =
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
  | '91' // Pagamento posterior
  | '99' // Outros

export type BandeiraType =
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

export interface PagamentoType {
  indicador?: 0 | 1
  forma: FormaPagamentoType
  valor: number
  cartao?: {
    tipo_integracao: 1 | 2
    cnpj?: string
    bandeira?: BandeiraType
    autorizacao?: string
  }
}

/** Grupo de imposto do item (ICMS, PIS, COFINS ou IBS/CBS), validado na entrada. */
export type ImpostoItemType = { [campo: string]: unknown }

export interface NfceItemType {
  codigo: string
  gtin: string
  descricao: string
  ncm: string
  cest?: string | null
  codigo_beneficio?: string | null
  cfop: string
  unidade: string
  quantidade: number
  valor_unitario: number
  frete?: number | null
  desconto?: number | null
  outras_despesas?: number | null
  icms: ImpostoItemType
  pis?: ImpostoItemType | null
  cofins?: ImpostoItemType | null
  ibscbs?: ImpostoItemType | null
}

interface NfceProps {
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
  pagamentos: PagamentoType[]
  informacoes_complementares: string | null
  protocolo: string | null
  data_autorizacao: Date | null
  xml: string | null
  created_at: Date
  updated_at: Date
}

export class Nfce {
  constructor(private props: NfceProps) {}

  get id() {
    return this.props.id
  }

  get emitente_id() {
    return this.props.emitente_id
  }

  get status() {
    return this.props.status
  }

  get ambiente() {
    return this.props.ambiente
  }

  get serie() {
    return this.props.serie
  }

  get numero() {
    return this.props.numero
  }

  get chave() {
    return this.props.chave
  }

  get codigo_numerico() {
    return this.props.codigo_numerico
  }

  get data_emissao() {
    return this.props.data_emissao
  }

  get indicador_presenca() {
    return this.props.indicador_presenca
  }

  get destinatario() {
    return this.props.destinatario
  }

  get transporte() {
    return this.props.transporte
  }

  get intermediacao() {
    return this.props.intermediacao
  }

  get pagamentos() {
    return this.props.pagamentos
  }

  get informacoes_complementares() {
    return this.props.informacoes_complementares
  }

  get protocolo() {
    return this.props.protocolo
  }

  get data_autorizacao() {
    return this.props.data_autorizacao
  }

  get xml() {
    return this.props.xml
  }

  get created_at() {
    return this.props.created_at
  }

  get updated_at() {
    return this.props.updated_at
  }
}
