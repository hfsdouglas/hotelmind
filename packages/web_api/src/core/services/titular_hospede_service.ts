import { normalize_hospede_input } from '@/core/entities/hospede'
import { HospedeNotFoundError } from '@/core/errors/hospede_errors'
import type {
  HospedeRecord,
  IHospedeRepository,
} from '@/core/repositories/hospedes/hospede.repository'
import type {
  IReservaHospedeRepository,
  ReservaTitularData,
} from '@/core/repositories/reservas/reserva_repository'
import { FnrhValidationService } from '@/core/services/fnrh_validation_service'
import { find_hospede_vinculado } from '@/core/services/hospede_vinculado_service'

export interface TitularHospedeInput {
  /** Guest chosen by the user (payload) or linked to the quote. */
  hospede_id?: string | null
  nome: string
  telefone?: string | null
  email?: string | null
}

export interface ResolvedTitular {
  hospede: HospedeRecord
  /** True when an existing guest record was linked (never overwritten). */
  existing: boolean
}

/**
 * Syncs the reservation holder (position 1) with the guest registry (RF18):
 * (a) the given `hospede_id`; (b) the single guest with the same phone;
 * (c) the single guest with the same e-mail; (d) a new guest from the holder
 * data. Ambiguous matches fall through. Always scoped to the JWT hotel.
 */
export class TitularHospedeService {
  constructor(
    private readonly hospedes: IHospedeRepository | undefined,
    private readonly reserva_hospedes: IReservaHospedeRepository,
    private readonly validation: FnrhValidationService = new FnrhValidationService()
  ) {}

  /**
   * Validates the holder data for the guest record without writing anything.
   * Throws HospedeValidationError.
   */
  validate(input: TitularHospedeInput): void {
    if (input.hospede_id) return
    normalize_hospede_input({
      nome_completo: input.nome,
      telefone: input.telefone,
      email: input.email,
    })
  }

  /** Finds or creates the holder guest. Creates only in step (d). */
  async resolve(
    hotel_id: string,
    input: TitularHospedeInput
  ): Promise<ResolvedTitular> {
    if (input.hospede_id) {
      const hospede = await find_hospede_vinculado(
        this.hospedes,
        hotel_id,
        input.hospede_id
      )
      return { hospede, existing: true }
    }
    if (!this.hospedes) throw new HospedeNotFoundError()

    const { endereco: _endereco, ...data } = normalize_hospede_input({
      nome_completo: input.nome,
      telefone: input.telefone,
      email: input.email,
    })

    for (const contact of [
      data.telefone ? { telefone: data.telefone } : null,
      data.email ? { email: data.email } : null,
    ]) {
      if (!contact) continue
      const matches = await this.hospedes.find_by_contact(hotel_id, contact, 2)
      if (matches.length === 1) return { hospede: matches[0], existing: true }
    }

    const hospede = await this.hospedes.create(hotel_id, data)
    return { hospede, existing: false }
  }

  /**
   * Pivot row of position 1 (RF19): an existing record is `sistema` at its
   * `updated_at`, `preenchida` when it passes the FNRH record rules, else
   * `pendente`; a record created now is `pendente` with no filler.
   * Computed before the reservation write; the reservation repository stores
   * it together with the reservation (RNF06).
   */
  async position(
    hotel_id: string,
    resolved: ResolvedTitular
  ): Promise<ReservaTitularData> {
    const base = { hospede_id: resolved.hospede.id }
    if (!resolved.existing) {
      return {
        ...base,
        ficha_status: 'pendente',
        preenchido_por: null,
        preenchido_em: null,
      }
    }
    const ficha = await this.reserva_hospedes.find_hospede_ficha(
      hotel_id,
      resolved.hospede.id
    )
    const complete = ficha ? this.validation.validar_ficha(ficha).valida : false
    return {
      ...base,
      ficha_status: complete ? 'preenchida' : 'pendente',
      preenchido_por: 'sistema',
      preenchido_em: new Date(resolved.hospede.updated_at),
    }
  }
}
