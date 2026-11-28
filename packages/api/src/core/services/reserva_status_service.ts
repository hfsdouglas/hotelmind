import type { ReservaStatus } from '@hotelmind/contracts'
import { ReservaTransicaoInvalidaError } from '@/core/errors/reserva_errors'
import type { UpdateReservaData } from '@/core/repositories/reservas/reserva_repository'

export type RealizationTimestamps = Pick<
  UpdateReservaData,
  'check_in_realizado_em' | 'check_out_realizado_em'
>

const TRANSICOES_VALIDAS: Record<ReservaStatus, ReservaStatus[]> = {
  a_confirmar: ['confirmada', 'check_in', 'cancelada'],
  confirmada: ['check_in', 'no_show', 'cancelada'],
  check_in: ['check_out'],
  check_out: [],
  no_show: [],
  cancelada: [],
}

export class ReservaStatusService {
  validar_transicao(atual: ReservaStatus, novo: ReservaStatus): void {
    if (atual === novo) return

    const permitidos = TRANSICOES_VALIDAS[atual] || []
    if (!permitidos.includes(novo)) {
      throw new ReservaTransicaoInvalidaError(atual, novo)
    }
  }

  /**
   * Instants to record when a status change performs the check-in or the
   * check-out. Empty for any other change, including a no-op to the same status.
   */
  realization_timestamps(
    atual: ReservaStatus,
    novo: ReservaStatus,
    now: Date
  ): RealizationTimestamps {
    if (atual === novo) return {}
    if (novo === 'check_in') return { check_in_realizado_em: now }
    if (novo === 'check_out') return { check_out_realizado_em: now }
    return {}
  }

  is_final(status: ReservaStatus): boolean {
    return (
      status === 'check_out' || status === 'no_show' || status === 'cancelada'
    )
  }

  permite_link_publico(status: ReservaStatus): boolean {
    return (
      status === 'a_confirmar' ||
      status === 'confirmada' ||
      status === 'check_in'
    )
  }

  bloqueia_disponibilidade(status: ReservaStatus): boolean {
    return (
      status === 'a_confirmar' ||
      status === 'confirmada' ||
      status === 'check_in' ||
      status === 'check_out'
    )
  }
}
