// MOCK: replace by POST /produtos/calcular_aliquotas
import type {
  ProdutoAliquotasEfetivas,
  ProdutoAliquotasInput,
} from '@hotelmind/contracts'
import { delay } from '../delay'

/** Quatro casas, como a alíquota vai no XML. */
function reduzir(aliquota: number, reducao: number): number {
  const efetiva = (aliquota * (100 - reducao)) / 100
  return Math.round(efetiva * 10_000) / 10_000
}

export async function calculateAliquotas(
  input: ProdutoAliquotasInput
): Promise<ProdutoAliquotasEfetivas> {
  await delay()
  return {
    ibs_uf: reduzir(input.ibs_uf, input.reducao_ibs),
    ibs_mun: reduzir(input.ibs_mun, input.reducao_ibs),
    cbs: reduzir(input.cbs, input.reducao_cbs),
  }
}
