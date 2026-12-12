// MOCK: replace by GET /pdv/quartos/:quarto/hospedes
import type { PaginatedResponse } from '@hotelmind/contracts'
import type { PdvHospedeQuarto } from '@/types/pdv'
import { delay } from '../delay'
import { paginar } from '../paginar'
import { hospedes_por_quarto } from './data'

export async function listHospedesQuarto(
  quarto: string
): Promise<PaginatedResponse<PdvHospedeQuarto>> {
  await delay()
  return paginar(structuredClone(hospedes_por_quarto[quarto] ?? []))
}
