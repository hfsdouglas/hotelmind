import type {
  DescontoDiarioInput,
  DescontoGeralInput,
} from '@hotelmind/contracts'
import {
  cents_to_valor_diaria,
  valor_diaria_to_cents,
} from '@/core/entities/tarifario'
import { DescontoInvalidError } from '@/core/errors/desconto_errors'

export interface DescontoNoiteInput {
  data: string
  vlbruto: string
}

export interface DescontoCalculationInput {
  noites: DescontoNoiteInput[]
  descontos_diarios?: DescontoDiarioInput[] | null
  /** When present it takes precedence over `descontos_diarios` (FR-006). */
  desconto_geral?: DescontoGeralInput | null
}

export interface DescontoNoiteResult {
  data: string
  vlbruto: string
  pcdesconto: number
  vlliquido: string
}

export interface DescontoCalculationResult {
  noites: DescontoNoiteResult[]
  valor_bruto_total: string
  valor_desconto_total: string
  valor_total: string
  /** Mean of the per-night percentuais, 2 decimals. */
  percentual_medio: number
  /** Highest effective percentual applied (general R$: overall percentual). */
  percentual_maximo_efetivo: number
}

function round2(value: number): number {
  return Math.round(value * 100 + 1e-9) / 100
}

function validate_percentual(pct: number): number {
  if (
    typeof pct !== 'number' ||
    !Number.isFinite(pct) ||
    pct < 0 ||
    pct > 100
  ) {
    throw new DescontoInvalidError(
      'O percentual de desconto deve estar entre 0 e 100.'
    )
  }
  const basis_points = Math.round(pct * 100)
  if (Math.abs(basis_points - pct * 100) > 1e-6) {
    throw new DescontoInvalidError(
      'O percentual de desconto aceita no máximo 2 casas decimais.'
    )
  }
  return basis_points
}

function desconto_in_cents(bruto_cents: number, basis_points: number) {
  return Math.round((bruto_cents * basis_points) / 10000)
}

export class DescontoService {
  calculate(input: DescontoCalculationInput): DescontoCalculationResult {
    const brutos = input.noites.map(n => valor_diaria_to_cents(n.vlbruto))
    const valor_bruto_total = brutos.reduce((acc, v) => acc + v, 0)
    const dates = new Set(input.noites.map(n => n.data))

    for (const item of input.descontos_diarios ?? []) {
      if (!dates.has(item.data)) {
        throw new DescontoInvalidError(
          `A data ${item.data} não corresponde a uma diária da estadia.`
        )
      }
      validate_percentual(item.pcdesconto)
    }

    let descontos: number[]
    let percentuais: number[]

    if (input.desconto_geral) {
      const { tipo, valor } = input.desconto_geral
      if (tipo === 'percentual') {
        const bp = validate_percentual(valor)
        descontos = brutos.map(b => desconto_in_cents(b, bp))
        percentuais = brutos.map(() => bp / 100)
      } else {
        const total_desconto = this.value_in_cents(valor)
        if (total_desconto > valor_bruto_total) {
          throw new DescontoInvalidError(
            'O desconto em R$ não pode ser maior que o valor bruto total.'
          )
        }
        descontos = this.distribute_amount(
          brutos,
          valor_bruto_total,
          total_desconto
        )
        percentuais = brutos.map((b, i) =>
          b === 0 ? 0 : round2((descontos[i] * 100) / b)
        )
      }
    } else {
      const by_date = new Map<string, number>()
      for (const item of input.descontos_diarios ?? []) {
        by_date.set(item.data, validate_percentual(item.pcdesconto))
      }
      const basis_points_list = input.noites.map(n => by_date.get(n.data) ?? 0)
      descontos = brutos.map((b, i) =>
        desconto_in_cents(b, basis_points_list[i])
      )
      percentuais = basis_points_list.map(bp => bp / 100)
    }

    const noites = input.noites.map((n, i) => ({
      data: n.data,
      vlbruto: cents_to_valor_diaria(brutos[i]),
      pcdesconto: percentuais[i],
      vlliquido: cents_to_valor_diaria(brutos[i] - descontos[i]),
    }))

    const total_desconto = descontos.reduce((acc, v) => acc + v, 0)
    const media =
      percentuais.length === 0
        ? 0
        : round2(
            percentuais.reduce((acc, v) => acc + v, 0) / percentuais.length
          )

    const geral_em_valor = input.desconto_geral?.tipo === 'valor'
    const effective_maximum = geral_em_valor
      ? valor_bruto_total === 0
        ? 0
        : round2((total_desconto * 100) / valor_bruto_total)
      : percentuais.reduce((acc, v) => Math.max(acc, v), 0)

    return {
      noites,
      valor_bruto_total: cents_to_valor_diaria(valor_bruto_total),
      valor_desconto_total: cents_to_valor_diaria(total_desconto),
      valor_total: cents_to_valor_diaria(valor_bruto_total - total_desconto),
      percentual_medio: media,
      percentual_maximo_efetivo: effective_maximum,
    }
  }

  private value_in_cents(value: number): number {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new DescontoInvalidError(
        'O desconto em R$ deve ser maior ou igual a zero.'
      )
    }
    const cents = Math.round(value * 100)
    if (Math.abs(cents - value * 100) > 1e-6) {
      throw new DescontoInvalidError(
        'O desconto em R$ aceita no máximo 2 casas decimais.'
      )
    }
    return cents
  }

  /** Proportional share per night; the rounding remainder goes to the last night. */
  private distribute_amount(
    brutos: number[],
    valor_bruto_total: number,
    total_desconto: number
  ): number[] {
    if (brutos.length === 0) return []
    if (valor_bruto_total === 0) return brutos.map(() => 0)

    const shares = brutos.map(b =>
      Math.round((total_desconto * b) / valor_bruto_total)
    )
    const last = brutos.length - 1
    const previous_sum = shares.slice(0, last).reduce((acc, v) => acc + v, 0)
    shares[last] = total_desconto - previous_sum
    return shares
  }
}
