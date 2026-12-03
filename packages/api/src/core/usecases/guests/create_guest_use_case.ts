import type { Guest, GuestInput } from '@hotelmind/contracts'
import { normalize_guest_input } from '@/core/entities/guest'
import { GuestDocumentConflictError } from '@/core/errors/guest_errors'
import type { IGuestAddressRepository } from '@/core/repositories/guest_addresses/guest_address.repository'
import type { IGuestRepository } from '@/core/repositories/guests/guest.repository'

export class CreateGuestUseCase {
  constructor(
    private readonly guest_repository: IGuestRepository,
    private readonly address_repository: IGuestAddressRepository
  ) {}

  async execute(hotel_id: string, input: GuestInput): Promise<Guest> {
    const { endereco, ...data } = normalize_guest_input(input)

    if (data.tipo_documento && data.numero_documento) {
      const existing = await this.guest_repository.find_by_document(
        hotel_id,
        data.tipo_documento,
        data.numero_documento
      )
      if (existing) throw new GuestDocumentConflictError()
    }

    const guest = await this.guest_repository.create(hotel_id, data)
    const address = endereco
      ? await this.address_repository.create(hotel_id, guest.id, endereco)
      : null
    return { ...guest, endereco: address }
  }
}
