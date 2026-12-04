import { normalize_guest_input } from '@/core/entities/guest'
import { GuestNotFoundError } from '@/core/errors/guest_errors'
import type {
  GuestRecord,
  IGuestRepository,
} from '@/core/repositories/guests/guest.repository'
import type {
  IReservaHospedeRepository,
  ReservaTitularData,
} from '@/core/repositories/reservas/reserva_repository'
import { FnrhValidationService } from '@/core/services/fnrh_validation_service'
import { find_linked_guest } from '@/core/services/linked_guest_service'

export interface TitularGuestInput {
  /** Guest chosen by the user (payload) or linked to the quote. */
  hospede_id?: string | null
  nome: string
  telefone?: string | null
  email?: string | null
}

export interface ResolvedTitular {
  guest: GuestRecord
  /** True when an existing guest record was linked (never overwritten). */
  existing: boolean
}

/**
 * Syncs the reservation holder (position 1) with the guest registry (RF18):
 * (a) the given `hospede_id`; (b) the single guest with the same phone;
 * (c) the single guest with the same e-mail; (d) a new guest from the holder
 * data. Ambiguous matches fall through. Always scoped to the JWT hotel.
 */
export class TitularGuestService {
  constructor(
    private readonly guests: IGuestRepository | undefined,
    private readonly hospedes: IReservaHospedeRepository,
    private readonly validation: FnrhValidationService = new FnrhValidationService()
  ) {}

  /**
   * Validates the holder data for the guest record without writing anything.
   * Throws GuestValidationError.
   */
  validate(input: TitularGuestInput): void {
    if (input.hospede_id) return
    normalize_guest_input({
      nome_completo: input.nome,
      telefone: input.telefone,
      email: input.email,
    })
  }

  /** Finds or creates the holder guest. Creates only in step (d). */
  async resolve(
    hotel_id: string,
    input: TitularGuestInput
  ): Promise<ResolvedTitular> {
    if (input.hospede_id) {
      const guest = await find_linked_guest(
        this.guests,
        hotel_id,
        input.hospede_id
      )
      return { guest, existing: true }
    }
    if (!this.guests) throw new GuestNotFoundError()

    const { endereco: _endereco, ...data } = normalize_guest_input({
      nome_completo: input.nome,
      telefone: input.telefone,
      email: input.email,
    })

    for (const contact of [
      data.telefone ? { telefone: data.telefone } : null,
      data.email ? { email: data.email } : null,
    ]) {
      if (!contact) continue
      const matches = await this.guests.find_by_contact(hotel_id, contact, 2)
      if (matches.length === 1) return { guest: matches[0], existing: true }
    }

    const guest = await this.guests.create(hotel_id, data)
    return { guest, existing: false }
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
    const base = { hospede_id: resolved.guest.id }
    if (!resolved.existing) {
      return {
        ...base,
        ficha_status: 'pendente',
        preenchido_por: null,
        preenchido_em: null,
      }
    }
    const ficha = await this.hospedes.find_guest_ficha(
      hotel_id,
      resolved.guest.id
    )
    const complete = ficha
      ? this.validation.validar_cadastro(ficha).valida
      : false
    return {
      ...base,
      ficha_status: complete ? 'preenchida' : 'pendente',
      preenchido_por: 'sistema',
      preenchido_em: new Date(resolved.guest.updated_at),
    }
  }
}
