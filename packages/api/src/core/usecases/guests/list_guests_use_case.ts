import type { Guest } from '@hotelmind/contracts'
import type { IGuestAddressRepository } from '@/core/repositories/guest_addresses/guest_address.repository'
import type {
  GuestPaginationInput,
  IGuestRepository,
} from '@/core/repositories/guests/guest.repository'
import type { PaginatedResult } from '@/core/repositories/pagination'

export class ListGuestsUseCase {
  constructor(
    private readonly guest_repository: IGuestRepository,
    private readonly address_repository: IGuestAddressRepository
  ) {}

  async execute(
    hotel_id: string,
    pagination: GuestPaginationInput
  ): Promise<PaginatedResult<Guest>> {
    const page = await this.guest_repository.list(hotel_id, {
      ...pagination,
      busca: pagination.busca?.trim() || undefined,
    })
    const addresses = await this.address_repository.list_by_guest_ids(
      hotel_id,
      page.data.map(guest => guest.id)
    )
    return {
      ...page,
      data: page.data.map(guest => ({
        ...guest,
        endereco: addresses.get(guest.id) ?? null,
      })),
    }
  }
}
