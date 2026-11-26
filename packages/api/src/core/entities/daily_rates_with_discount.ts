import type { DiscountCalculationResult } from '@/core/services/discount_service'

interface NightBase {
  data: string
  tarifario_id: string
  tarifario_nome: string
  valor_diaria: string
}

/** Merges the priced nights with the per-night discount result. */
export function build_daily_rates(
  nights: NightBase[],
  calculation: DiscountCalculationResult
) {
  return nights.map((night, index) => ({
    data: night.data,
    tarifario_id: night.tarifario_id,
    tarifario_nome: night.tarifario_nome,
    valor_diaria: night.valor_diaria,
    gross_value: calculation.nights[index].gross_value,
    discount_percentage: calculation.nights[index].discount_percentage,
    net_value: calculation.nights[index].net_value,
  }))
}
