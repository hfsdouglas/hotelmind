/**
 * Test double of the server discount computation used by the edit PUT handlers
 * (quotes and reservations): applies the discount fields of a PUT body onto the
 * saved nights and recomputes the totals, mirroring the API in cents.
 */
export interface MockNight {
  data: string
  tarifario_id: string
  tarifario_nome: string
  valor_diaria: string
  gross_value?: string
  discount_percentage?: number
  net_value?: string
}

export interface DiscountBody {
  daily_discounts?: { data: string; discount_percentage: number }[]
  general_discount?: { type: 'percentual' | 'valor'; value: number } | null
  discount_authorization_token?: string | null
}

export interface DiscountedNights {
  nights: MockNight[]
  gross_total: string
  discount_total: string
  valor_total: string
  discount_type: 'percentual' | 'valor' | null
  discount_value: number | null
  /** Highest percentage the user asked for (compared with the user limit). */
  effective_percentage: number
}

const to_cents = (value: string | number) => Math.round(Number(value) * 100)
const money = (cents: number) => (cents / 100).toFixed(2)

export function has_discount_fields(body: DiscountBody) {
  return (
    body.daily_discounts !== undefined || body.general_discount !== undefined
  )
}

export function apply_discount_body(
  saved_nights: MockNight[],
  body: DiscountBody
): DiscountedNights {
  const grosses = saved_nights.map(n =>
    to_cents(n.gross_value ?? n.valor_diaria)
  )
  const gross_total = grosses.reduce((acc, v) => acc + v, 0)
  const general = body.general_discount ?? null
  let discounts = grosses.map(() => 0)

  if (general?.type === 'percentual') {
    discounts = grosses.map(g => Math.round((g * general.value) / 100))
  } else if (general?.type === 'valor') {
    const total = to_cents(general.value)
    discounts = grosses.map(g =>
      gross_total === 0 ? 0 : Math.round((total * g) / gross_total)
    )
    const last = discounts.length - 1
    discounts[last] =
      total - discounts.slice(0, last).reduce((acc, v) => acc + v, 0)
  } else if (body.daily_discounts) {
    discounts = saved_nights.map((n, i) => {
      const found = body.daily_discounts?.find(d => d.data === n.data)
      return found
        ? Math.round((grosses[i] * found.discount_percentage) / 100)
        : 0
    })
  }

  const nights = saved_nights.map((n, i) => ({
    ...n,
    gross_value: money(grosses[i]),
    discount_percentage:
      grosses[i] === 0
        ? 0
        : Number(((discounts[i] * 100) / grosses[i]).toFixed(2)),
    net_value: money(grosses[i] - discounts[i]),
    valor_diaria: money(grosses[i] - discounts[i]),
  }))
  const discount_total = discounts.reduce((acc, v) => acc + v, 0)

  return {
    nights,
    gross_total: money(gross_total),
    discount_total: money(discount_total),
    valor_total: money(gross_total - discount_total),
    discount_type: general?.type ?? null,
    discount_value: general?.value ?? null,
    effective_percentage:
      general?.type === 'valor'
        ? gross_total === 0
          ? 0
          : (discount_total * 100) / gross_total
        : Math.max(0, ...nights.map(n => n.discount_percentage ?? 0)),
  }
}
