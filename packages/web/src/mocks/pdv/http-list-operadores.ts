// MOCK: replace by GET /pdv/operadores
import type { PaginatedResponse } from '@hotelmind/contracts'
import type { PdvOperador } from '@/types/pdv'
import { delay } from '../delay'
import { paginar } from '../paginar'
import { operadores } from './data'

export async function listOperadores(): Promise<
  PaginatedResponse<PdvOperador>
> {
  await delay()
  return paginar(structuredClone(operadores))
}
