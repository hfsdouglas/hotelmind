import {
  GuestLinkedToReservationsError,
  GuestNotFoundError,
} from '@/core/errors/guest_errors'
import type { IGuestRepository } from '@/core/repositories/guests/guest.repository'

export class DeleteGuestUseCase {
  constructor(private readonly guest_repository: IGuestRepository) {}

  async execute(hotel_id: string, id: string): Promise<void> {
    const guest = await this.guest_repository.find_by_id(hotel_id, id)
    if (!guest) throw new GuestNotFoundError()

    const links = await this.guest_repository.count_reservation_links(
      hotel_id,
      id
    )
    if (links > 0) throw new GuestLinkedToReservationsError(links)

    await this.guest_repository.delete(hotel_id, id)
  }
}
