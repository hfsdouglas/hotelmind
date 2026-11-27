import type { Guest, GuestInput } from '@hotelmind/contracts'
import { normalize_guest_input } from '@/core/entities/guest'
import {
  GuestDocumentConflictError,
  GuestNotFoundError,
} from '@/core/errors/guest_errors'
import type { IGuestRepository } from '@/core/repositories/guests/guest.repository'

export class UpdateGuestUseCase {
  constructor(private readonly guest_repository: IGuestRepository) {}

  /** Full replace: omitted optional fields (endereco included) become null. */
  async execute(
    hotel_id: string,
    id: string,
    input: GuestInput
  ): Promise<Guest> {
    const current = await this.guest_repository.find_by_id(hotel_id, id)
    if (!current) throw new GuestNotFoundError()

    const data = normalize_guest_input(input)

    if (data.tipo_documento && data.numero_documento) {
      const existing = await this.guest_repository.find_by_document(
        hotel_id,
        data.tipo_documento,
        data.numero_documento
      )
      if (existing && existing.id !== id) {
        throw new GuestDocumentConflictError()
      }
    }

    const updated = await this.guest_repository.update(hotel_id, id, data)
    if (!updated) throw new GuestNotFoundError()
    return updated
  }
}
