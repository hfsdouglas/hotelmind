import {
  cents_to_valor_diaria,
  normalize_valor_diaria,
  valor_diaria_to_cents,
} from '@/core/entities/tarifario'

export interface DescontoTotalsInput {
  valor_total: string | number
  valor_bruto_total?: string | number | null
  valor_desconto_total?: string | number | null
  noites: { vlliquido?: string | number | null }[]
}

export interface DescontoTotals {
  valor_total: string
  valor_bruto_total: string
  valor_desconto_total: string
}

/**
 * Normalizes and validates the discount totals of a quote/reservation:
 * discount <= gross, gross - discount = net, and (when the nights carry their
 * net value) sum of nightly net = net total. Without discount data, gross is
 * the net total and the discount is 0.00.
 */
export function resolve_desconto_totals(
  input: DescontoTotalsInput,
  create_error: (message: string) => Error
): DescontoTotals {
  const valor_desconto_total = normalize_valor_diaria(
    input.valor_desconto_total ?? '0.00'
  )
  const desconto_cents = valor_diaria_to_cents(valor_desconto_total)
  const bruto_provided = input.valor_bruto_total
    ? normalize_valor_diaria(input.valor_bruto_total)
    : null
  // Rows created before the discount columns carry a 0.00 gross default.
  const valid_bruto =
    bruto_provided &&
    (valor_diaria_to_cents(bruto_provided) > 0 || desconto_cents > 0)
      ? bruto_provided
      : null

  const valor_bruto_total =
    valid_bruto ??
    (input.valor_total
      ? normalize_valor_diaria(
          cents_to_valor_diaria(
            valor_diaria_to_cents(normalize_valor_diaria(input.valor_total)) +
              desconto_cents
          )
        )
      : '0.00')
  const bruto_cents = valor_diaria_to_cents(valor_bruto_total)

  if (desconto_cents > bruto_cents) {
    throw create_error('O desconto não pode ser maior que o valor bruto total.')
  }

  const valor_total = normalize_valor_diaria(input.valor_total)
  const total_cents = valor_diaria_to_cents(valor_total)

  if (bruto_cents - desconto_cents !== total_cents) {
    throw create_error(
      'O valor total deve ser igual ao valor bruto menos o desconto.'
    )
  }

  const noites_with_net = input.noites.every(
    n => n.vlliquido !== undefined && n.vlliquido !== null
  )
  if (input.noites.length > 0 && noites_with_net) {
    const sum = input.noites.reduce(
      (acc, n) => acc + valor_diaria_to_cents(String(n.vlliquido)),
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
    valor_bruto_total,
    valor_desconto_total,
  }
}

export function normalize_desconto_valor(
  value: number | string | { toString(): string } | null | undefined
): number | null {
  if (value === null || value === undefined) return null
  return Number(value)
}
