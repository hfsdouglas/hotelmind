import type { Reserva, ReservaStatus } from '@hotelmind/contracts'
import { format } from 'date-fns'

export type SituacaoCheckIn = 'pendente' | 'realizado'

export const STATUS_ELEGIVEIS_CHECK_IN: readonly ReservaStatus[] = [
  'a_confirmar',
  'confirmada',
  'check_in',
]

export interface FiltrosCheckInDia {
  situacao?: SituacaoCheckIn
  fichas_pendentes?: boolean
}

export interface PaginaLocal<T> {
  data: T[]
  meta: {
    pagina: number
    limite: number
    total: number
    ultima_pagina: number
  }
}

export function data_hoje_iso(hoje: Date): string {
  return format(hoje, 'yyyy-MM-dd')
}

export function situacao_check_in(reserva: Reserva): SituacaoCheckIn {
  return reserva.status === 'check_in' ? 'realizado' : 'pendente'
}

export function tem_fichas_pendentes(reserva: Reserva): boolean {
  return reserva.fichas_preenchidas < reserva.total_hospedes
}

const collator = new Intl.Collator('pt-BR', { numeric: true })

function comparar(a: Reserva, b: Reserva): number {
  const por_suite = collator.compare(
    a.quarto?.identificacao ?? '',
    b.quarto?.identificacao ?? ''
  )
  if (por_suite !== 0) return por_suite
  return collator.compare(a.codigo, b.codigo)
}

export function filtrar_check_ins_do_dia(
  reservas: Reserva[],
  filtros: FiltrosCheckInDia
): Reserva[] {
  return reservas
    .filter(r => STATUS_ELEGIVEIS_CHECK_IN.includes(r.status))
    .filter(r => !filtros.situacao || situacao_check_in(r) === filtros.situacao)
    .filter(r => !filtros.fichas_pendentes || tem_fichas_pendentes(r))
    .sort(comparar)
}

export function paginar_local<T>(
  itens: T[],
  pagina: number,
  limite: number
): PaginaLocal<T> {
  const total = itens.length
  const inicio = (pagina - 1) * limite
  return {
    data: itens.slice(inicio, inicio + limite),
    meta: {
      pagina,
      limite,
      total,
      ultima_pagina: Math.max(1, Math.ceil(total / limite)),
    },
  }
}
