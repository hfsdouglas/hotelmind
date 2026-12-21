import type { Ambiente } from '@/app/types/ambiente'
import type { UF } from '@/app/types/uf'

/** Prestador (grupo `prest`): é o emitente cadastrado. */
export interface NFSeEmitente {
  cnpj: string
  razao_social: string
  inscricao_municipal: string | null
  cep: string
  logradouro: string
  numero: string
  complemento: string | null
  bairro: string
  cmun: string
  estado: UF
  telefone: string | null
  email: string | null
  // regTrib
  op_simp_nac: 1 | 2 | 3
  reg_ap_trib_sn: 1 | 2 | 3 | null
  reg_esp_trib?: 0 | 1 | 2 | 3 | 4 | 5 | 6
}

export interface NFSeEndereco {
  cmun: string
  cep: string
  logradouro: string
  numero: string
  complemento?: string
  bairro: string
}

/** Tomador (grupo `toma`), pessoa no Brasil. */
export type NFSeTomador = ({ cnpj: string } | { cpf: string }) & {
  nome?: string
  endereco?: NFSeEndereco
  telefone?: string
  email?: string
}

/** Total aproximado dos tributos (`totTrib`): uma das duas formas sem valores estimados. */
export type NFSeTotTrib = { ind_tot_trib: 0 } | { p_tot_trib_sn: number }

/** Dados da DPS. Os nomes seguem as colunas da tabela `nfse`. */
export interface NFSeData {
  emitente: NFSeEmitente
  serie: number
  n_dps: number
  dh_emi: Date
  d_compet: Date
  c_loc_prestacao: string
  c_trib_nac: string
  c_trib_mun?: string
  c_nbs?: string
  x_desc_serv: string
  x_inf_comp?: string
  v_serv: number
  v_desc_incond?: number
  v_desc_cond?: number
  trib_issqn: 1 | 2 | 3 | 4
  tp_ret_issqn: 1 | 2 | 3
  p_aliq?: number
  toma?: NFSeTomador
  tot_trib: NFSeTotTrib
}

export interface NFSeXML {
  /** Identificador da DPS (45 posições), usado em `GET /dps/{id}`. */
  id: string
  xml: string
}

export interface DocNFSeProps {
  nfse: NFSeData
  ambiente: Ambiente
  /** Sem a chave e o certificado, a DPS sai sem assinatura (preview). */
  chave_privada?: string
  certificado?: string
}
