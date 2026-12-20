import type { NFSeData, NFSeEmitente } from '@/app/types/nfse'
import type { CrtType } from '@/core/entities/emitente'
import type { EmitenteResponse } from '@/core/repositories/emitente/emitente.repository'
import type { NfseResponse } from '@/core/repositories/nfse/nfse.repository'

// Situação no Simples Nacional (`opSimpNac`) pelo CRT: 1 e 2 são ME/EPP
// optantes (3), 3 é não optante (1) e 4 é MEI (2).
const OP_SIMP_NAC: Record<CrtType, NFSeEmitente['op_simp_nac']> = {
  1: 3,
  2: 3,
  3: 1,
  4: 2,
}

/** Monta os dados da DPS para o `DocNFSe` a partir da nota salva e do emitente. */
export function montar_nfse_data(
  nfse: NfseResponse,
  emitente: EmitenteResponse
): NFSeData {
  // O regime de apuração pode estar ausente; o `DocNFSe` recusa o que faltar.
  const prestador = {
    cnpj: emitente.cnpj,
    razao_social: emitente.razao_social,
    inscricao_municipal: emitente.inscricao_municipal,
    cep: emitente.cep,
    logradouro: emitente.logradouro,
    numero: emitente.numero,
    complemento: emitente.complemento,
    bairro: emitente.bairro,
    cmun: emitente.cmun,
    estado: emitente.estado,
    telefone: emitente.telefone,
    email: emitente.email,
    op_simp_nac: OP_SIMP_NAC[emitente.crt],
    reg_ap_trib_sn: emitente.reg_ap_trib_sn,
    reg_esp_trib: emitente.reg_esp_trib,
  } as NFSeEmitente

  return {
    emitente: prestador,
    serie: nfse.serie,
    n_dps: nfse.n_dps,
    dh_emi: nfse.dh_emi,
    d_compet: nfse.d_compet,
    c_loc_prestacao: nfse.c_loc_prestacao,
    c_trib_nac: nfse.c_trib_nac,
    c_trib_mun: nfse.c_trib_mun ?? undefined,
    c_nbs: nfse.c_nbs ?? undefined,
    x_desc_serv: nfse.x_desc_serv,
    x_inf_comp: nfse.x_inf_comp ?? undefined,
    v_serv: nfse.v_serv,
    v_desc_incond: nfse.v_desc_incond ?? undefined,
    v_desc_cond: nfse.v_desc_cond ?? undefined,
    trib_issqn: nfse.trib_issqn,
    tp_ret_issqn: nfse.tp_ret_issqn,
    p_aliq: nfse.p_aliq ?? undefined,
    toma: nfse.toma ?? undefined,
    tot_trib: nfse.tot_trib,
  }
}
