import type {
  DiariaReserva,
  NoiteCalculadaOrcamento,
} from '@hotelmind/contracts'
import { useMemo } from 'react'
import type { GrossNight, InitialDiscounts } from '@/hooks/use_daily_discount'

type SavedNight = NoiteCalculadaOrcamento | DiariaReserva

interface UseEditDiscountNightsInput {
  saved_nights: SavedNight[]
  discount_type: 'percentual' | 'valor' | null
  discount_value: number | null
  pricing_changed: boolean
  recalculated_nights: GrossNight[]
}

/**
 * Picks the source of the nights of an edit page: the saved ones (with the
 * saved discounts as seed) while the pricing keys are unchanged, otherwise the
 * recalculated ones with no seed (discounts start at zero).
 */
export function useEditDiscountNights({
  saved_nights,
  discount_type,
  discount_value,
  pricing_changed,
  recalculated_nights,
}: UseEditDiscountNightsInput): {
  nights: GrossNight[]
  initial?: InitialDiscounts
} {
  const saved = useMemo(
    () => ({
      nights: saved_nights.map(n => ({
        data: n.data,
        gross_value: Number(n.gross_value ?? n.valor_diaria),
        tarifario_nome: n.tarifario_nome,
      })),
      initial: {
        nights: saved_nights.map(n => ({
          data: n.data,
          discount_percentage: n.discount_percentage ?? 0,
          net_value: Number(n.net_value ?? n.gross_value ?? n.valor_diaria),
        })),
        general:
          discount_type !== null && discount_value !== null
            ? { type: discount_type, value: Number(discount_value) }
            : null,
      } satisfies InitialDiscounts,
    }),
    [saved_nights, discount_type, discount_value]
  )

  if (pricing_changed) return { nights: recalculated_nights }
  return saved
}
