import type { AmbienteType } from '@/core/entities/emitente'
import type {
  GrupoJsonType,
  NfseTomadorType,
  NfseTotTribType,
  StatusNfseType,
} from '@/core/entities/nfse'

export interface NfseRequest {
  emitente_id: string
  status?: StatusNfseType
  tp_amb: AmbienteType
  serie: number
  n_dps: number
  dh_emi: Date
  d_compet: Date
  c_loc_prestacao: string
  c_trib_nac: string
  c_trib_mun?: string | null
  c_nbs?: string | null
  x_desc_serv: string
  x_inf_comp?: string | null
  v_serv: number
  v_desc_incond?: number | null
  v_desc_cond?: number | null
  trib_issqn: 1 | 2 | 3 | 4
  tp_ret_issqn: 1 | 2 | 3
  p_aliq?: number | null
  toma?: NfseTomadorType | null
  interm?: GrupoJsonType | null
  trib_fed?: GrupoJsonType | null
  tot_trib: NfseTotTribType
  ibscbs?: GrupoJsonType | null
  chave_acesso?: string | null
  n_nfse?: string | null
  dh_proc?: Date | null
  v_issqn?: number | null
  v_liq?: number | null
  xml?: string | null
}

export interface NfseResponse {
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

export interface NfseRepository {
  find_by_id(id: string, emitente_id?: string): Promise<NfseResponse | null>
  find_by_dps(
    emitente_id: string,
    tp_amb: AmbienteType,
    serie: number,
    n_dps: number
  ): Promise<NfseResponse | null>
  create(data: NfseRequest): Promise<NfseResponse>
  update(
    id: string,
    emitente_id: string,
    data: Partial<Omit<NfseRequest, 'emitente_id'>>
  ): Promise<NfseResponse>
}
