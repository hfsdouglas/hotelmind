export type AmbienteType = 1 | 2

export type CrtType = 1 | 2 | 3 | 4

export type UFType =
  | 'AC'
  | 'AL'
  | 'AM'
  | 'AP'
  | 'BA'
  | 'CE'
  | 'DF'
  | 'ES'
  | 'GO'
  | 'MA'
  | 'MG'
  | 'MS'
  | 'MT'
  | 'PA'
  | 'PB'
  | 'PE'
  | 'PI'
  | 'PR'
  | 'RJ'
  | 'RN'
  | 'RO'
  | 'RR'
  | 'RS'
  | 'SC'
  | 'SE'
  | 'SP'
  | 'TO'

interface EmitenteProps {
  id: string
  emitente_id: string
  cnpj: string
  razao_social: string
  nome_fantasia: string | null
  inscricao_estadual: string
  crt: CrtType
  cep: string
  logradouro: string
  numero: string
  complemento: string | null
  bairro: string
  cmun: string
  cidade: string
  estado: UFType
  telefone: string | null
  email: string | null
  inscricao_municipal: string | null
  reg_ap_trib_sn: 1 | 2 | 3 | null
  reg_esp_trib: 0 | 1 | 2 | 3 | 4 | 5 | 6
  ambiente: AmbienteType
  certificado: string | null
  certificado_password: string | null
  csc_id: string | null
  csc_token: string | null
  invoicy_key: string
  invoicy_secret: string | null // segredo: sem getter
  created_at: Date
  updated_at: Date
}

export class Emitente {
  constructor(private props: EmitenteProps) {}

  get id() {
    return this.props.id
  }

  get emitente_id() {
    return this.props.emitente_id
  }

  get cnpj() {
    return this.props.cnpj
  }

  get razao_social() {
    return this.props.razao_social
  }

  get nome_fantasia() {
    return this.props.nome_fantasia
  }

  get inscricao_estadual() {
    return this.props.inscricao_estadual
  }

  get crt() {
    return this.props.crt
  }

  get cep() {
    return this.props.cep
  }

  get logradouro() {
    return this.props.logradouro
  }

  get numero() {
    return this.props.numero
  }

  get complemento() {
    return this.props.complemento
  }

  get bairro() {
    return this.props.bairro
  }

  get cmun() {
    return this.props.cmun
  }

  get cidade() {
    return this.props.cidade
  }

  get estado() {
    return this.props.estado
  }

  get telefone() {
    return this.props.telefone
  }

  get email() {
    return this.props.email
  }

  get inscricao_municipal() {
    return this.props.inscricao_municipal
  }

  get reg_ap_trib_sn() {
    return this.props.reg_ap_trib_sn
  }

  get reg_esp_trib() {
    return this.props.reg_esp_trib
  }

  get ambiente() {
    return this.props.ambiente
  }

  get csc_id() {
    return this.props.csc_id
  }

  get invoicy_key() {
    return this.props.invoicy_key
  }

  get created_at() {
    return this.props.created_at
  }

  get updated_at() {
    return this.props.updated_at
  }
}
