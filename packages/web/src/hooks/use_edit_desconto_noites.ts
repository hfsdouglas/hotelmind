import type {
  DiariaReserva,
  NoiteCalculadaOrcamento,
} from '@hotelmind/contracts'
import { useMemo } from 'react'
import type { InitialDescontos, NoiteBruta } from '@/hooks/use_desconto_diario'

type SavedNoite = NoiteCalculadaOrcamento | DiariaReserva

interface UseEditDescontoNoitesInput {
  saved_noites: SavedNoite[]
  desconto_tipo: 'percentual' | 'valor' | null
  desconto_valor: number | null
  pricing_changed: boolean
  recalculated_noites: NoiteBruta[]
}

/**
 * Picks the source of the nights of an edit page: the saved ones (with the
 * saved discounts as seed) while the pricing keys are unchanged, otherwise the
 * recalculated ones with no seed (discounts start at zero).
 */
export function useEditDescontoNoites({
  saved_noites,
  desconto_tipo,
  desconto_valor,
  pricing_changed,
  recalculated_noites,
}: UseEditDescontoNoitesInput): {
  noites: NoiteBruta[]
  initial?: InitialDescontos
} {
  const saved = useMemo(
    () => ({
      noites: saved_noites.map(n => ({
        data: n.data,
        vlbruto: Number(n.vlbruto ?? n.valor_diaria),
        tarifario_nome: n.tarifario_nome,
      })),
      initial: {
        noites: saved_noites.map(n => ({
          data: n.data,
          pcdesconto: n.pcdesconto ?? 0,
          vlliquido: Number(n.vlliquido ?? n.vlbruto ?? n.valor_diaria),
        })),
        geral:
          desconto_tipo !== null && desconto_valor !== null
            ? { tipo: desconto_tipo, valor: Number(desconto_valor) }
            : null,
      } satisfies InitialDescontos,
    }),
    [saved_noites, desconto_tipo, desconto_valor]
  )

  if (pricing_changed) return { noites: recalculated_noites }
  return saved
}
