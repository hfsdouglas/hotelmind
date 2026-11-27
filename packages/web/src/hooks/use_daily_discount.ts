import { useMemo, useState } from 'react'

export type GeneralDiscountType = 'percentual' | 'valor'

export interface GrossNight {
  data: string
  gross_value: number
  tarifario_nome?: string
}

export interface DailyRow {
  data: string
  tarifario_nome: string
  gross_value: number
  discount_percentage: number
  net_value: number
}

/** Saved discounts used to pre-fill the edit pages. */
export interface InitialDiscounts {
  nights: { data: string; discount_percentage: number; net_value: number }[]
  general: { type: GeneralDiscountType; value: number } | null
}

export interface DailyDiscountOptions {
  initial?: InitialDiscounts
}

export interface DiscountsPayload {
  general_discount?: { type: GeneralDiscountType; value: number } | null
  daily_discounts?: { data: string; discount_percentage: number }[]
}

type Origin = 'general' | 'daily' | null

interface DiscountState {
  key: string
  /** Percentage per night as typed (may be invalid, e.g. 150 or NaN). */
  percentages: number[]
  /** Discount in cents per night, mirroring the server computation. */
  discounts_cents: number[]
  type: GeneralDiscountType
  /** Last value typed in the general field (kept even when invalid). */
  typed_general: number | null
  origin: Origin
  /** True once the user changed any discount since the (re)seed. */
  dirty: boolean
}

const MSG_PERCENTAGE = 'O desconto deve estar entre 0 e 100.'
const MSG_VALUE_EXCEEDS = 'O desconto excede o valor bruto total.'
const MSG_VALUE_NEGATIVE = 'O desconto não pode ser negativo.'

function to_cents_value(value: number) {
  return Math.round(value * 100)
}

function round_to_two(value: number) {
  return Math.round(value * 100 + 1e-9) / 100
}

function valid_percentage(pct: number) {
  return (
    Number.isFinite(pct) &&
    pct >= 0 &&
    pct <= 100 &&
    Math.abs(Math.round(pct * 100) - pct * 100) < 1e-6
  )
}

function discount_from_percentage(gross_cents: number, pct: number) {
  if (!valid_percentage(pct)) return 0
  return Math.round((gross_cents * Math.round(pct * 100)) / 10000)
}

function nights_key(nights: GrossNight[]) {
  return nights.map(n => `${n.data}:${n.gross_value}`).join('|')
}

function initial_state(
  nights: GrossNight[],
  seed?: InitialDiscounts
): DiscountState {
  if (seed) {
    return {
      key: nights_key(nights),
      percentages: nights.map(
        (_, i) => seed.nights[i]?.discount_percentage ?? 0
      ),
      discounts_cents: nights.map((n, i) => {
        const saved = seed.nights[i]
        if (!saved) return 0
        return Math.max(
          0,
          to_cents_value(n.gross_value) - to_cents_value(saved.net_value)
        )
      }),
      type: seed.general?.type ?? 'percentual',
      typed_general: seed.general?.value ?? null,
      origin: seed.general ? 'general' : 'daily',
      dirty: false,
    }
  }
  return {
    key: nights_key(nights),
    percentages: nights.map(() => 0),
    discounts_cents: nights.map(() => 0),
    type: 'percentual',
    typed_general: null,
    origin: null,
    dirty: false,
  }
}

/** Proportional share per night; the cent remainder goes to the last night. */
function distribute_amount(grosses: number[], discount_total: number) {
  const total = grosses.reduce((acc, v) => acc + v, 0)
  if (grosses.length === 0 || total === 0) return grosses.map(() => 0)
  const shares = grosses.map(b => Math.round((discount_total * b) / total))
  const last = grosses.length - 1
  shares[last] =
    discount_total - shares.slice(0, last).reduce((acc, v) => acc + v, 0)
  return shares
}

export function useDailyDiscount(
  nights: GrossNight[],
  options?: DailyDiscountOptions
) {
  const key = nights_key(nights)
  const seed = options?.initial
  // The seed belongs to the nights the page opened with; it is re-applied
  // whenever the nights return to that key.
  const [seed_key_state, setSeedKey] = useState<string | null>(null)
  let seed_key = seed_key_state
  if (seed_key === null && seed && nights.length > 0) {
    // Saved nights arrived after mount (async page data).
    seed_key = key
    setSeedKey(key)
  }
  const seed_for = (current_key: string) =>
    current_key === seed_key ? seed : undefined
  const [saved_state, setState] = useState<DiscountState>(() =>
    initial_state(nights, seed)
  )

  let state = saved_state
  if (saved_state.key !== key) {
    state = initial_state(nights, seed_for(key))
    setState(state)
  }

  const grosses = useMemo(
    () => nights.map(n => to_cents_value(n.gross_value)),
    [nights]
  )
  const gross_total_cents = grosses.reduce((acc, v) => acc + v, 0)
  const total_discount_cents = state.discounts_cents.reduce(
    (acc, v) => acc + v,
    0
  )

  const rows: DailyRow[] = nights.map((night, i) => ({
    data: night.data,
    tarifario_nome: night.tarifario_nome ?? '',
    gross_value: night.gross_value,
    discount_percentage: state.percentages[i],
    net_value: (grosses[i] - state.discounts_cents[i]) / 100,
  }))

  const mean_percentage =
    rows.length === 0
      ? 0
      : round_to_two(
          state.percentages.reduce(
            (acc, p) => acc + (Number.isFinite(p) ? p : 0),
            0
          ) / rows.length
        )

  let general_error: string | null = null
  if (state.typed_general !== null) {
    const typed = state.typed_general
    if (!Number.isFinite(typed) || typed < 0) {
      general_error =
        state.type === 'percentual' ? MSG_PERCENTAGE : MSG_VALUE_NEGATIVE
    } else if (state.type === 'percentual' && !valid_percentage(typed)) {
      general_error = MSG_PERCENTAGE
    } else if (
      state.type === 'valor' &&
      to_cents_value(typed) > gross_total_cents
    ) {
      general_error = MSG_VALUE_EXCEEDS
    }
  }

  const valid_rows = state.percentages.every(valid_percentage)
  const valid = valid_rows && general_error === null

  const derived_general =
    state.type === 'percentual' ? mean_percentage : total_discount_cents / 100
  const general_discount = {
    type: state.type,
    value: state.typed_general ?? derived_general,
  }

  const effective_percentage =
    state.origin === 'general' && state.type === 'valor'
      ? gross_total_cents === 0
        ? 0
        : round_to_two((total_discount_cents * 100) / gross_total_cents)
      : state.percentages.reduce(
          (max, p) => (Number.isFinite(p) ? Math.max(max, p) : max),
          0
        )

  function apply_general(
    type: GeneralDiscountType,
    value: number,
    base: DiscountState
  ): DiscountState {
    const next_state: DiscountState = {
      ...base,
      type,
      typed_general: value,
      origin: 'general',
    }
    if (!Number.isFinite(value) || value < 0) return next_state

    if (type === 'percentual') {
      if (!valid_percentage(value)) return next_state
      return {
        ...next_state,
        percentages: grosses.map(() => value),
        discounts_cents: grosses.map(b => discount_from_percentage(b, value)),
      }
    }

    const total_cents_value = to_cents_value(value)
    if (total_cents_value > gross_total_cents) return next_state
    const shares = distribute_amount(grosses, total_cents_value)
    return {
      ...next_state,
      percentages: grosses.map((b, i) =>
        b === 0 ? 0 : round_to_two((shares[i] * 100) / b)
      ),
      discounts_cents: shares,
    }
  }

  function setDailyDiscount(index: number, value: number) {
    setState(prev => ({
      ...prev,
      percentages: prev.percentages.map((p, i) => (i === index ? value : p)),
      discounts_cents: prev.discounts_cents.map((c, i) =>
        i === index ? discount_from_percentage(grosses[i], value) : c
      ),
      typed_general: null,
      origin: 'daily',
      dirty: true,
    }))
  }

  function setGeneralDiscount(value: number) {
    setState(prev => ({
      ...apply_general(prev.type, value, prev),
      dirty: true,
    }))
  }

  function toggleGeneralType(type: GeneralDiscountType) {
    setState(prev =>
      type === prev.type
        ? prev
        : { ...prev, type, typed_general: null, dirty: true }
    )
  }

  function reset() {
    setState(initial_state(nights, seed_for(key)))
  }

  /** Clamps the offending discounts down to `limit` percent (modal cancelled). */
  function clampToPercentage(limit: number) {
    setState(prev => {
      const discount_total = prev.discounts_cents.reduce((acc, v) => acc + v, 0)
      if (prev.origin === 'general' && prev.type === 'valor') {
        const maximum = Math.floor((gross_total_cents * limit) / 100) / 100
        const current = prev.typed_general ?? discount_total / 100
        return apply_general('valor', Math.min(current, maximum), prev)
      }
      if (prev.origin === 'general') {
        const mean = round_to_two(
          prev.percentages.reduce((acc, p) => acc + p, 0) /
            Math.max(prev.percentages.length, 1)
        )
        const current = prev.typed_general ?? mean
        return apply_general('percentual', Math.min(current, limit), prev)
      }
      return {
        ...prev,
        percentages: prev.percentages.map(p => (p > limit ? limit : p)),
        discounts_cents: prev.percentages.map((p, i) =>
          discount_from_percentage(grosses[i], p > limit ? limit : p)
        ),
      }
    })
  }

  function buildPayload(): DiscountsPayload {
    if (!seed) return build_discounts()
    if (!state.dirty || !valid) return {}
    const payload = build_discounts()
    return payload.general_discount || payload.daily_discounts
      ? payload
      : { daily_discounts: [], general_discount: null }
  }

  function build_discounts(): DiscountsPayload {
    if (!valid) return {}
    if (state.origin === 'general') {
      return state.typed_general !== null && state.typed_general > 0
        ? { general_discount: general_discount }
        : state.typed_general === null && general_discount.value > 0
          ? { general_discount: general_discount }
          : {}
    }
    const dailyRates = rows
      .filter(l => l.discount_percentage > 0)
      .map(l => ({ data: l.data, discount_percentage: l.discount_percentage }))
    return dailyRates.length > 0 ? { daily_discounts: dailyRates } : {}
  }

  return {
    rows,
    gross_total: gross_total_cents / 100,
    net_total: (gross_total_cents - total_discount_cents) / 100,
    total_discount: total_discount_cents / 100,
    general_discount,
    general_error,
    valid,
    dirty: state.dirty,
    effective_percentage,
    setDailyDiscount,
    setGeneralDiscount,
    toggleGeneralType,
    reset,
    clampToPercentage,
    buildPayload,
  }
}
