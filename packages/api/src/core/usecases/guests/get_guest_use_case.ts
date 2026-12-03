import type { Guest } from '@hotelmind/contracts'
import { GuestNotFoundError } from '@/core/errors/guest_errors'
import type { IGuestAddressRepository } from '@/core/repositories/guest_addresses/guest_address.repository'
import type { IGuestRepository } from '@/core/repositories/guests/guest.repository'

export class GetGuestUseCase {
  constructor(
    private readonly guest_repository: IGuestRepository,
    private readonly address_repository: IGuestAddressRepository
  ) {}

  async execute(hotel_id: string, id: string): Promise<Guest> {
    const guest = await this.guest_repository.find_by_id(hotel_id, id)
    if (!guest) throw new GuestNotFoundError()
    const address = await this.address_repository.find_by_guest_id(hotel_id, id)
    return { ...guest, endereco: address }
  }
}
