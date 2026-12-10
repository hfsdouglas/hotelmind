import type { SaveFichaPayload } from '@hotelmind/contracts'
import type { ReservaHospede } from '@/core/entities/reserva_hospede'
import {
  FnrhLinkInvalidoError,
  ReservaHospedeDuplicadoError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import type {
  IReservaHospedeRepository,
  IReservaRepository,
} from '@/core/repositories/reservas/reserva_repository'
import type { FichaHospedeService } from '@/core/services/ficha_hospede_service'
import { FnrhValidationService } from '@/core/services/fnrh_validation_service'
import { ReservaStatusService } from '@/core/services/reserva_status_service'

export interface SalvarFichaPublicaInput {
  token: string
  posicao: number
  dados: SaveFichaPayload
}

export class SalvarFichaPublicaUseCase {
  constructor(
    private readonly reservas_repo: IReservaRepository,
    private readonly reserva_hospedes_repo: IReservaHospedeRepository,
    private readonly ficha_hospede_service: FichaHospedeService,
    private readonly validation_service: FnrhValidationService = new FnrhValidationService(),
    private readonly status_service: ReservaStatusService = new ReservaStatusService()
  ) {}

  async execute(input: SalvarFichaPublicaInput): Promise<ReservaHospede> {
    const { token, posicao, dados } = input

    const reserva = await this.reservas_repo.find_by_token_fnrh(token)
    if (!reserva?.token_fnrh_ativo) {
      throw new FnrhLinkInvalidoError()
    }

    if (!this.status_service.permite_link_publico(reserva.status)) {
      throw new FnrhLinkInvalidoError()
    }

    const hoje = new Date().toISOString().slice(0, 10)
    if (hoje > reserva.check_out) {
      throw new FnrhLinkInvalidoError()
    }

    if (posicao < 1 || posicao > reserva.total_hospedes) {
      throw new ReservaValidationError(
        `Posição de hóspede inválida. A reserva possui ${reserva.total_hospedes} hóspede(s).`
      )
    }

    const current =
      await this.reserva_hospedes_repo.find_by_reserva_and_posicao(
        reserva.hotel_id,
        reserva.id,
        posicao
      )

    // Resolve o cadastro e valida a ficha completa (cadastro atual + payload)
    // antes de qualquer escrita (RF21, RF28).
    const plan = await this.ficha_hospede_service.plan(
      reserva.hotel_id,
      current,
      dados
    )
    this.validation_service.validar_e_lancar(plan.merged)

    if (plan.hospede_id) {
      const rows = await this.reserva_hospedes_repo.find_by_reserva_id(
        reserva.hotel_id,
        reserva.id
      )
      const occupied = rows.some(
        row => row.posicao !== posicao && row.hospede_id === plan.hospede_id
      )
      if (occupied) throw new ReservaHospedeDuplicadoError()
    }

    const hospede_id = await this.ficha_hospede_service.apply(plan)

    return this.reserva_hospedes_repo.upsert_ficha(
      reserva.hotel_id,
      reserva.id,
      posicao,
      {
        hospede_id,
        ficha_status: 'preenchida',
        preenchido_por: 'cliente',
        preenchido_em: new Date(),
        motivo_viagem: plan.merged.motivo_viagem ?? null,
        meio_transporte: plan.merged.meio_transporte ?? null,
        responsavel_posicao: plan.merged.responsavel_posicao ?? null,
      }
    )
  }
}
