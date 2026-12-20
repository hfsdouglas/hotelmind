import type { NfseResponse } from '@/core/repositories/nfse/nfse.repository'
import { to_number } from '@/core/utils/prisma'

/** Registro da tabela `nfse`, com os campos Decimal convertidos em número. */
export function to_nfse_response(nfse: Record<string, unknown>) {
  const response = {
    ...nfse,
    v_serv: Number(nfse.v_serv),
    v_desc_incond: to_number(nfse.v_desc_incond),
    v_desc_cond: to_number(nfse.v_desc_cond),
    p_aliq: to_number(nfse.p_aliq),
    v_issqn: to_number(nfse.v_issqn),
    v_liq: to_number(nfse.v_liq),
  }

  return response as unknown as NfseResponse
}
