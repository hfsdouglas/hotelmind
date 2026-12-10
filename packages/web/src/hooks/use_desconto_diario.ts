import { useMemo, useState } from 'react'

export type DescontoTipo = 'percentual' | 'valor'

export interface NoiteBruta {
  data: string
  vlbruto: number
  tarifario_nome?: string
}

export interface DailyRow {
  data: string
  tarifario_nome: string
  vlbruto: number
  pcdesconto: number
  vlliquido: number
}

/** Saved discounts used to pre-fill the edit pages. */
export interface InitialDescontos {
  noites: { data: string; pcdesconto: number; vlliquido: number }[]
  geral: { tipo: DescontoTipo; valor: number } | null
}

export interface DescontoDiarioOptions {
  initial?: InitialDescontos
}

export interface DescontosPayload {
  desconto_geral?: { tipo: DescontoTipo; valor: number } | null
  descontos_diarios?: { data: string; pcdesconto: number }[]
}

type Origin = 'geral' | 'diario' | null

interface DescontoState {
  key: string
  /** Percentual per night as typed (may be invalid, e.g. 150 or NaN). */
  percentuais: number[]
  /** Discount in cents per night, mirroring the server computation. */
  descontos_cents: number[]
  tipo: DescontoTipo
  /** Last value typed in the general field (kept even when invalid). */
  geral_digitado: number | null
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

function percentual_valido(pct: number) {
  return (
    Number.isFinite(pct) &&
    pct >= 0 &&
    pct <= 100 &&
    Math.abs(Math.round(pct * 100) - pct * 100) < 1e-6
  )
}

function desconto_from_percentual(bruto_cents: number, pct: number) {
  if (!percentual_valido(pct)) return 0
  return Math.round((bruto_cents * Math.round(pct * 100)) / 10000)
}

function noites_key(noites: NoiteBruta[]) {
  return noites.map(n => `${n.data}:${n.vlbruto}`).join('|')
}

function initial_state(
  noites: NoiteBruta[],
  seed?: InitialDescontos
): DescontoState {
  if (seed) {
    return {
      key: noites_key(noites),
      percentuais: noites.map((_, i) => seed.noites[i]?.pcdesconto ?? 0),
      descontos_cents: noites.map((n, i) => {
        const saved = seed.noites[i]
        if (!saved) return 0
        return Math.max(
          0,
          to_cents_value(n.vlbruto) - to_cents_value(saved.vlliquido)
        )
      }),
      tipo: seed.geral?.tipo ?? 'percentual',
      geral_digitado: seed.geral?.valor ?? null,
      origin: seed.geral ? 'geral' : 'diario',
      dirty: false,
    }
  }
  return {
    key: noites_key(noites),
    percentuais: noites.map(() => 0),
    descontos_cents: noites.map(() => 0),
    tipo: 'percentual',
    geral_digitado: null,
    origin: null,
    dirty: false,
  }
}

/** Proportional share per night; the cent remainder goes to the last night. */
function distribute_amount(brutos: number[], valor_desconto_total: number) {
  const total = brutos.reduce((acc, v) => acc + v, 0)
  if (brutos.length === 0 || total === 0) return brutos.map(() => 0)
  const shares = brutos.map(b => Math.round((valor_desconto_total * b) / total))
  const last = brutos.length - 1
  shares[last] =
    valor_desconto_total - shares.slice(0, last).reduce((acc, v) => acc + v, 0)
  return shares
}

export function useDescontoDiario(
  noites: NoiteBruta[],
  options?: DescontoDiarioOptions
) {
  const key = noites_key(noites)
  const seed = options?.initial
  // The seed belongs to the nights the page opened with; it is re-applied
  // whenever the nights return to that key.
  const [seed_key_state, setSeedKey] = useState<string | null>(null)
  let seed_key = seed_key_state
  if (seed_key === null && seed && noites.length > 0) {
    // Saved nights arrived after mount (async page data).
    seed_key = key
    setSeedKey(key)
  }
  const seed_for = (current_key: string) =>
    current_key === seed_key ? seed : undefined
  const [saved_state, setState] = useState<DescontoState>(() =>
    initial_state(noites, seed)
  )

  let state = saved_state
  if (saved_state.key !== key) {
    state = initial_state(noites, seed_for(key))
    setState(state)
  }

  const brutos = useMemo(
    () => noites.map(n => to_cents_value(n.vlbruto)),
    [noites]
  )
  const valor_bruto_total_cents = brutos.reduce((acc, v) => acc + v, 0)
  const total_desconto_cents = state.descontos_cents.reduce(
    (acc, v) => acc + v,
    0
  )

  const rows: DailyRow[] = noites.map((noite, i) => ({
    data: noite.data,
    tarifario_nome: noite.tarifario_nome ?? '',
    vlbruto: noite.vlbruto,
    pcdesconto: state.percentuais[i],
    vlliquido: (brutos[i] - state.descontos_cents[i]) / 100,
  }))

  const media_percentual =
    rows.length === 0
      ? 0
      : round_to_two(
          state.percentuais.reduce(
            (acc, p) => acc + (Number.isFinite(p) ? p : 0),
            0
          ) / rows.length
        )

  let erro_geral: string | null = null
  if (state.geral_digitado !== null) {
    const typed = state.geral_digitado
    if (!Number.isFinite(typed) || typed < 0) {
      erro_geral =
        state.tipo === 'percentual' ? MSG_PERCENTAGE : MSG_VALUE_NEGATIVE
    } else if (state.tipo === 'percentual' && !percentual_valido(typed)) {
      erro_geral = MSG_PERCENTAGE
    } else if (
      state.tipo === 'valor' &&
      to_cents_value(typed) > valor_bruto_total_cents
    ) {
      erro_geral = MSG_VALUE_EXCEEDS
    }
  }

  const valid_rows = state.percentuais.every(percentual_valido)
  const valid = valid_rows && erro_geral === null

  const geral_derivado =
    state.tipo === 'percentual' ? media_percentual : total_desconto_cents / 100
  const desconto_geral = {
    tipo: state.tipo,
    valor: state.geral_digitado ?? geral_derivado,
  }

  const percentual_efetivo =
    state.origin === 'geral' && state.tipo === 'valor'
      ? valor_bruto_total_cents === 0
        ? 0
        : round_to_two((total_desconto_cents * 100) / valor_bruto_total_cents)
      : state.percentuais.reduce(
          (max, p) => (Number.isFinite(p) ? Math.max(max, p) : max),
          0
        )

  function apply_geral(
    type: DescontoTipo,
    value: number,
    base: DescontoState
  ): DescontoState {
    const next_state: DescontoState = {
      ...base,
      tipo: type,
      geral_digitado: value,
      origin: 'geral',
    }
    if (!Number.isFinite(value) || value < 0) return next_state

    if (type === 'percentual') {
      if (!percentual_valido(value)) return next_state
      return {
        ...next_state,
        percentuais: brutos.map(() => value),
        descontos_cents: brutos.map(b => desconto_from_percentual(b, value)),
      }
    }

    const total_cents_value = to_cents_value(value)
    if (total_cents_value > valor_bruto_total_cents) return next_state
    const shares = distribute_amount(brutos, total_cents_value)
    return {
      ...next_state,
      percentuais: brutos.map((b, i) =>
        b === 0 ? 0 : round_to_two((shares[i] * 100) / b)
      ),
      descontos_cents: shares,
    }
  }

  function setDescontoDiario(index: number, value: number) {
    setState(prev => ({
      ...prev,
      percentuais: prev.percentuais.map((p, i) => (i === index ? value : p)),
      descontos_cents: prev.descontos_cents.map((c, i) =>
        i === index ? desconto_from_percentual(brutos[i], value) : c
      ),
      geral_digitado: null,
      origin: 'diario',
      dirty: true,
    }))
  }

  function setDescontoGeral(value: number) {
    setState(prev => ({
      ...apply_geral(prev.tipo, value, prev),
      dirty: true,
    }))
  }

  function toggleTipoGeral(type: DescontoTipo) {
    setState(prev =>
      type === prev.tipo
        ? prev
        : { ...prev, tipo: type, geral_digitado: null, dirty: true }
    )
  }

  function reset() {
    setState(initial_state(noites, seed_for(key)))
  }

  /** Clamps the offending discounts down to `limit` percent (modal cancelled). */
  function clampToPercentual(limit: number) {
    setState(prev => {
      const valor_desconto_total = prev.descontos_cents.reduce(
        (acc, v) => acc + v,
        0
      )
      if (prev.origin === 'geral' && prev.tipo === 'valor') {
        const maximum =
          Math.floor((valor_bruto_total_cents * limit) / 100) / 100
        const current = prev.geral_digitado ?? valor_desconto_total / 100
        return apply_geral('valor', Math.min(current, maximum), prev)
      }
      if (prev.origin === 'geral') {
        const mean = round_to_two(
          prev.percentuais.reduce((acc, p) => acc + p, 0) /
            Math.max(prev.percentuais.length, 1)
        )
        const current = prev.geral_digitado ?? mean
        return apply_geral('percentual', Math.min(current, limit), prev)
      }
      return {
        ...prev,
        percentuais: prev.percentuais.map(p => (p > limit ? limit : p)),
        descontos_cents: prev.percentuais.map((p, i) =>
          desconto_from_percentual(brutos[i], p > limit ? limit : p)
        ),
      }
    })
  }

  function buildPayload(): DescontosPayload {
    if (!seed) return build_descontos()
    if (!state.dirty || !valid) return {}
    const payload = build_descontos()
    return payload.desconto_geral || payload.descontos_diarios
      ? payload
      : { descontos_diarios: [], desconto_geral: null }
  }

  function build_descontos(): DescontosPayload {
    if (!valid) return {}
    if (state.origin === 'geral') {
      return state.geral_digitado !== null && state.geral_digitado > 0
        ? { desconto_geral: desconto_geral }
        : state.geral_digitado === null && desconto_geral.valor > 0
          ? { desconto_geral: desconto_geral }
          : {}
    }
    const diarias = rows
      .filter(l => l.pcdesconto > 0)
      .map(l => ({ data: l.data, pcdesconto: l.pcdesconto }))
    return diarias.length > 0 ? { descontos_diarios: diarias } : {}
  }

  return {
    rows,
    valor_bruto_total: valor_bruto_total_cents / 100,
    total_liquido: (valor_bruto_total_cents - total_desconto_cents) / 100,
    total_desconto: total_desconto_cents / 100,
    desconto_geral,
    erro_geral,
    valid,
    dirty: state.dirty,
    percentual_efetivo,
    setDescontoDiario,
    setDescontoGeral,
    toggleTipoGeral,
    reset,
    clampToPercentual,
    buildPayload,
  }
}
