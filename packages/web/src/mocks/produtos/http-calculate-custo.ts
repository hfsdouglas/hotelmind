// MOCK: replace by POST /produtos/calcular_custo
import type { ProdutoCusto, ProdutoCustoInput } from '@hotelmind/contracts'
import { delay } from '../delay'
import { calcular_custo } from './calcular-custo'

export async function calculateCusto(
  input: ProdutoCustoInput
): Promise<ProdutoCusto> {
  await delay()
  return calcular_custo(input)
}
