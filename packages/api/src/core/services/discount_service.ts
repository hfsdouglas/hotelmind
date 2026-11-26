import type {
  DailyDiscountInput,
  GeneralDiscountInput,
} from '@hotelmind/contracts'
import {
  cents_to_valor_diaria,
  valor_diaria_to_cents,
} from '@/core/entities/tarifario'
import { DiscountInvalidError } from '@/core/errors/discount_errors'

export interface DiscountNightInput {
  data: string
  gross_value: string
}

export interface DiscountCalculationInput {
  nights: DiscountNightInput[]
  daily_discounts?: DailyDiscountInput[] | null
  /** When present it takes precedence over `daily_discounts` (FR-006). */
  general_discount?: GeneralDiscountInput | null
}

export interface DiscountNightResult {
  data: string
  gross_value: string
  discount_percentage: number
  net_value: string
}

export interface DiscountCalculationResult {
  nights: DiscountNightResult[]
  gross_total: string
  discount_total: string
  valor_total: string
  /** Mean of the per-night percentages, 2 decimals. */
  average_percentage: number
  /** Highest effective percentage applied (general R$: overall percentage). */
  effective_maximum_percentage: number
}

function round2(value: number): number {
  return Math.round(value * 100 + 1e-9) / 100
}

function validate_percentage(pct: number): number {
  if (
    typeof pct !== 'number' ||
    !Number.isFinite(pct) ||
    pct < 0 ||
    pct > 100
  ) {
    throw new DiscountInvalidError(
      'O percentual de desconto deve estar entre 0 e 100.'
    )
  }
  const basis_points = Math.round(pct * 100)
  if (Math.abs(basis_points - pct * 100) > 1e-6) {
    throw new DiscountInvalidError(
      'O percentual de desconto aceita no máximo 2 casas decimais.'
    )
  }
  return basis_points
}

function discount_in_cents(gross_cents: number, basis_points: number) {
  return Math.round((gross_cents * basis_points) / 10000)
}

export class DiscountService {
  calculate(input: DiscountCalculationInput): DiscountCalculationResult {
    const grosses = input.nights.map(n => valor_diaria_to_cents(n.gross_value))
    const gross_total = grosses.reduce((acc, v) => acc + v, 0)
    const dates = new Set(input.nights.map(n => n.data))

    for (const item of input.daily_discounts ?? []) {
      if (!dates.has(item.data)) {
        throw new DiscountInvalidError(
          `A data ${item.data} não corresponde a uma diária da estadia.`
        )
      }
      validate_percentage(item.discount_percentage)
    }

    let discounts: number[]
    let percentages: number[]

    if (input.general_discount) {
      const { type, value } = input.general_discount
      if (type === 'percentual') {
        const bp = validate_percentage(value)
        discounts = grosses.map(b => discount_in_cents(b, bp))
        percentages = grosses.map(() => bp / 100)
      } else {
        const total_discount = this.value_in_cents(value)
        if (total_discount > gross_total) {
          throw new DiscountInvalidError(
            'O desconto em R$ não pode ser maior que o valor bruto total.'
          )
        }
        discounts = this.distribute_amount(grosses, gross_total, total_discount)
        percentages = grosses.map((b, i) =>
          b === 0 ? 0 : round2((discounts[i] * 100) / b)
        )
      }
    } else {
      const by_date = new Map<string, number>()
      for (const item of input.daily_discounts ?? []) {
        by_date.set(item.data, validate_percentage(item.discount_percentage))
      }
      const basis_points_list = input.nights.map(n => by_date.get(n.data) ?? 0)
      discounts = grosses.map((b, i) =>
        discount_in_cents(b, basis_points_list[i])
      )
      percentages = basis_points_list.map(bp => bp / 100)
    }

    const nights = input.nights.map((n, i) => ({
      data: n.data,
      gross_value: cents_to_valor_diaria(grosses[i]),
      discount_percentage: percentages[i],
      net_value: cents_to_valor_diaria(grosses[i] - discounts[i]),
    }))

    const total_discount = discounts.reduce((acc, v) => acc + v, 0)
    const media =
      percentages.length === 0
        ? 0
        : round2(
            percentages.reduce((acc, v) => acc + v, 0) / percentages.length
          )

    const general_value = input.general_discount?.type === 'valor'
    const effective_maximum = general_value
      ? gross_total === 0
        ? 0
        : round2((total_discount * 100) / gross_total)
      : percentages.reduce((acc, v) => Math.max(acc, v), 0)

    return {
      nights,
      gross_total: cents_to_valor_diaria(gross_total),
      discount_total: cents_to_valor_diaria(total_discount),
      valor_total: cents_to_valor_diaria(gross_total - total_discount),
      average_percentage: media,
      effective_maximum_percentage: effective_maximum,
    }
  }

  private value_in_cents(value: number): number {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new DiscountInvalidError(
        'O desconto em R$ deve ser maior ou igual a zero.'
      )
    }
    const cents = Math.round(value * 100)
    if (Math.abs(cents - value * 100) > 1e-6) {
      throw new DiscountInvalidError(
        'O desconto em R$ aceita no máximo 2 casas decimais.'
      )
    }
    return cents
  }

  /** Proportional share per night; the rounding remainder goes to the last night. */
  private distribute_amount(
    grosses: number[],
    gross_total: number,
    total_discount: number
  ): number[] {
    if (grosses.length === 0) return []
    if (gross_total === 0) return grosses.map(() => 0)

    const shares = grosses.map(b =>
      Math.round((total_discount * b) / gross_total)
    )
    const last = grosses.length - 1
    const previous_sum = shares.slice(0, last).reduce((acc, v) => acc + v, 0)
    shares[last] = total_discount - previous_sum
    return shares
  }
}
