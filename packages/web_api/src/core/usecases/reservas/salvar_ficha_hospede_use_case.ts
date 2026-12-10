import type { SaveFichaPayload } from '@hotelmind/contracts'
import type { ReservaHospede } from '@/core/entities/reserva_hospede'
import {
  ReservaHospedeDuplicadoError,
  ReservaNotFoundError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import type {
  IReservaHospedeRepository,
  IReservaRepository,
} from '@/core/repositories/reservas/reserva_repository'
import type { FichaHospedeService } from '@/core/services/ficha_hospede_service'
import { FnrhValidationService } from '@/core/services/fnrh_validation_service'

export interface SalvarFichaHospedeInput {
  reserva_id: string
  hotel_id: string
  posicao: number
  dados: SaveFichaPayload
}

export class SalvarFichaHospedeUseCase {
  constructor(
    private readonly reservas_repo: IReservaRepository,
    private readonly reserva_hospedes_repo: IReservaHospedeRepository,
    private readonly ficha_hospede_service: FichaHospedeService,
    private readonly validation_service: FnrhValidationService = new FnrhValidationService()
  ) {}

  async execute(input: SalvarFichaHospedeInput): Promise<ReservaHospede> {
    const { reserva_id, hotel_id, posicao, dados } = input

    const reserva = await this.reservas_repo.find_by_id(reserva_id, hotel_id)
    if (!reserva) {
      throw new ReservaNotFoundError()
    }

    if (posicao < 1 || posicao > reserva.total_hospedes) {
      throw new ReservaValidationError(
        `Posição de hóspede inválida. A reserva possui ${reserva.total_hospedes} hóspede(s).`
      )
    }

    const current =
      await this.reserva_hospedes_repo.find_by_reserva_and_posicao(
        hotel_id,
        reserva.id,
        posicao
      )

    // Resolve o cadastro e valida a ficha completa (cadastro atual + payload)
    // antes de qualquer escrita (RF21, RF28).
    const plan = await this.ficha_hospede_service.plan(hotel_id, current, dados)
    this.validation_service.validar_e_lancar(plan.merged)

    if (plan.hospede_id) {
      const rows = await this.reserva_hospedes_repo.find_by_reserva_id(
        hotel_id,
        reserva.id
      )
      const occupied = rows.some(
        row => row.posicao !== posicao && row.hospede_id === plan.hospede_id
      )
      if (occupied) throw new ReservaHospedeDuplicadoError()
    }

    const hospede_id = await this.ficha_hospede_service.apply(plan)

    return this.reserva_hospedes_repo.upsert_ficha(
      hotel_id,
      reserva.id,
      posicao,
      {
        hospede_id,
        ficha_status: 'preenchida',
        preenchido_por: 'hotel',
        preenchido_em: new Date(),
        motivo_viagem: plan.merged.motivo_viagem ?? null,
        meio_transporte: plan.merged.meio_transporte ?? null,
        responsavel_posicao: plan.merged.responsavel_posicao ?? null,
      }
    )
  }
}
