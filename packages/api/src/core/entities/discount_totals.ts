import {
  cents_to_valor_diaria,
  normalize_valor_diaria,
  valor_diaria_to_cents,
} from '@/core/entities/tarifario'

export interface DiscountTotalsInput {
  valor_total: string | number
  gross_total?: string | number | null
  discount_total?: string | number | null
  nights: { net_value?: string | number | null }[]
}

export interface DiscountTotals {
  valor_total: string
  gross_total: string
  discount_total: string
}

/**
 * Normalizes and validates the discount totals of a quote/reservation:
 * discount <= gross, gross - discount = net, and (when the nights carry their
 * net value) sum of nightly net = net total. Without discount data, gross is
 * the net total and the discount is 0.00.
 */
export function resolve_discount_totals(
  input: DiscountTotalsInput,
  create_error: (message: string) => Error
): DiscountTotals {
  const discount_total = normalize_valor_diaria(input.discount_total ?? '0.00')
  const discount_cents = valor_diaria_to_cents(discount_total)
  const gross_provided = input.gross_total
    ? normalize_valor_diaria(input.gross_total)
    : null
  // Rows created before the discount columns carry a 0.00 gross default.
  const valid_gross =
    gross_provided &&
    (valor_diaria_to_cents(gross_provided) > 0 || discount_cents > 0)
      ? gross_provided
      : null

  const gross_total =
    valid_gross ??
    (input.valor_total
      ? normalize_valor_diaria(
          cents_to_valor_diaria(
            valor_diaria_to_cents(normalize_valor_diaria(input.valor_total)) +
              discount_cents
          )
        )
      : '0.00')
  const gross_cents = valor_diaria_to_cents(gross_total)

  if (discount_cents > gross_cents) {
    throw create_error('O desconto não pode ser maior que o valor bruto total.')
  }

  const valor_total = normalize_valor_diaria(input.valor_total)
  const total_cents = valor_diaria_to_cents(valor_total)

  if (gross_cents - discount_cents !== total_cents) {
    throw create_error(
      'O valor total deve ser igual ao valor bruto menos o desconto.'
    )
  }

  const nights_with_net = input.nights.every(
    n => n.net_value !== undefined && n.net_value !== null
  )
  if (input.nights.length > 0 && nights_with_net) {
    const sum = input.nights.reduce(
      (acc, n) => acc + valor_diaria_to_cents(String(n.net_value)),
      0
    )
    if (sum !== total_cents) {
      throw create_error(
        'A soma dos valores líquidos das diárias deve ser igual ao valor total.'
      )
    }
  }

  return {
    valor_total,
    gross_total,
    discount_total,
  }
}

export function normalize_discount_value(
  value: number | string | { toString(): string } | null | undefined
): number | null {
  if (value === null || value === undefined) return null
  return Number(value)
}
