import type { AmbienteType } from './emitente'

export type StatusNfseType =
  | 'salva'
  | 'pendente'
  | 'rejeitada'
  | 'autorizada'
  | 'cancelada'
  | 'substituida'

/** Grupo opcional da DPS guardado como JSON, validado na entrada. */
export type GrupoJsonType = { [campo: string]: unknown }

export interface NfseEnderecoType {
  cmun: string
  cep: string
  logradouro: string
  numero: string
  complemento?: string
  bairro: string
}

export type NfseTomadorType = ({ cnpj: string } | { cpf: string }) & {
  nome?: string
  endereco?: NfseEnderecoType
  telefone?: string
  email?: string
}

export type NfseTotTribType = { ind_tot_trib: 0 } | { p_tot_trib_sn: number }

interface NfseProps {
  id: string
  emitente_id: string
  status: StatusNfseType
  tp_amb: AmbienteType
  serie: number
  n_dps: number
  dh_emi: Date
  d_compet: Date
  c_loc_prestacao: string
  c_trib_nac: string
  c_trib_mun: string | null
  c_nbs: string | null
  x_desc_serv: string
  x_inf_comp: string | null
  v_serv: number
  v_desc_incond: number | null
  v_desc_cond: number | null
  trib_issqn: 1 | 2 | 3 | 4
  tp_ret_issqn: 1 | 2 | 3
  p_aliq: number | null
  toma: NfseTomadorType | null
  interm: GrupoJsonType | null
  trib_fed: GrupoJsonType | null
  tot_trib: NfseTotTribType
  ibscbs: GrupoJsonType | null
  chave_acesso: string | null
  n_nfse: string | null
  dh_proc: Date | null
  v_issqn: number | null
  v_liq: number | null
  xml: string | null
  created_at: Date
  updated_at: Date
}

export class Nfse {
  constructor(private props: NfseProps) {}

  get id() {
    return this.props.id
  }

  get emitente_id() {
    return this.props.emitente_id
  }

  get status() {
    return this.props.status
  }

  get tp_amb() {
    return this.props.tp_amb
  }

  get serie() {
    return this.props.serie
  }

  get n_dps() {
    return this.props.n_dps
  }

  get dh_emi() {
    return this.props.dh_emi
  }

  get d_compet() {
    return this.props.d_compet
  }

  get c_loc_prestacao() {
    return this.props.c_loc_prestacao
  }

  get c_trib_nac() {
    return this.props.c_trib_nac
  }

  get c_trib_mun() {
    return this.props.c_trib_mun
  }

  get c_nbs() {
    return this.props.c_nbs
  }

  get x_desc_serv() {
    return this.props.x_desc_serv
  }

  get x_inf_comp() {
    return this.props.x_inf_comp
  }

  get v_serv() {
    return this.props.v_serv
  }

  get v_desc_incond() {
    return this.props.v_desc_incond
  }

  get v_desc_cond() {
    return this.props.v_desc_cond
  }

  get trib_issqn() {
    return this.props.trib_issqn
  }

  get tp_ret_issqn() {
    return this.props.tp_ret_issqn
  }

  get p_aliq() {
    return this.props.p_aliq
  }

  get toma() {
    return this.props.toma
  }

  get interm() {
    return this.props.interm
  }

  get trib_fed() {
    return this.props.trib_fed
  }

  get tot_trib() {
    return this.props.tot_trib
  }

  get ibscbs() {
    return this.props.ibscbs
  }

  get chave_acesso() {
    return this.props.chave_acesso
  }

  get n_nfse() {
    return this.props.n_nfse
  }

  get dh_proc() {
    return this.props.dh_proc
  }

  get v_issqn() {
    return this.props.v_issqn
  }

  get v_liq() {
    return this.props.v_liq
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
