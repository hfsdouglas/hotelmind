import type { DescontoCalculationResult } from '@/core/services/desconto_service'

interface NoiteBase {
  data: string
  tarifario_id: string
  tarifario_nome: string
  valor_diaria: string
}

/** Merges the priced nights with the per-night discount result. */
export function build_diarias(
  noites: NoiteBase[],
  calculation: DescontoCalculationResult
) {
  return noites.map((noite, index) => ({
    data: noite.data,
    tarifario_id: noite.tarifario_id,
    tarifario_nome: noite.tarifario_nome,
    valor_diaria: noite.valor_diaria,
    vlbruto: calculation.noites[index].vlbruto,
    pcdesconto: calculation.noites[index].pcdesconto,
    vlliquido: calculation.noites[index].vlliquido,
  }))
}
