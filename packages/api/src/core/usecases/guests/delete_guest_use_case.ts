import {
  GuestLinkedToQuotesError,
  GuestLinkedToReservationsError,
  GuestNotFoundError,
} from '@/core/errors/guest_errors'
import type { IGuestAddressRepository } from '@/core/repositories/guest_addresses/guest_address.repository'
import type { IGuestRepository } from '@/core/repositories/guests/guest.repository'

export class DeleteGuestUseCase {
  constructor(
    private readonly guest_repository: IGuestRepository,
    private readonly address_repository: IGuestAddressRepository
  ) {}

  async execute(hotel_id: string, id: string): Promise<void> {
    const guest = await this.guest_repository.find_by_id(hotel_id, id)
    if (!guest) throw new GuestNotFoundError()

    const links = await this.guest_repository.count_reservation_links(
      hotel_id,
      id
    )
    if (links > 0) throw new GuestLinkedToReservationsError(links)

    const quote_links = await this.guest_repository.count_quote_links(
      hotel_id,
      id
    )
    if (quote_links > 0) throw new GuestLinkedToQuotesError(quote_links)

    await this.address_repository.delete(hotel_id, id)
    await this.guest_repository.delete(hotel_id, id)
  }
}
