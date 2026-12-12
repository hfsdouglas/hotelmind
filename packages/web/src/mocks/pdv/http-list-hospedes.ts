// MOCK: replace by GET /pdv/hospedes
import type { PaginatedResponse } from '@hotelmind/contracts'
import { normalizeSearchTerm } from '@hotelmind/ui'
import type { PdvHospede } from '@/types/pdv'
import { delay } from '../delay'
import { paginar } from '../paginar'
import { hospedes } from './data'

export interface ListHospedesParams {
  busca?: string
  pagina?: number
  limite?: number
}

/** Hosted guests searchable by name, room or reservation number. */
export async function listHospedes(
  params: ListHospedesParams = {}
): Promise<PaginatedResponse<PdvHospede>> {
  await delay()
  const termo = normalizeSearchTerm(params.busca ?? '')
  const filtrados = hospedes.filter(h =>
    normalizeSearchTerm(
      `${h.nome} ${h.quarto} ${h.reserva_numero} ${h.categoria_quarto}`
    ).includes(termo)
  )
  return paginar(structuredClone(filtrados), params.pagina, params.limite)
}
