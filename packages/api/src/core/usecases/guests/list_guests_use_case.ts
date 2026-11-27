import type { Guest } from '@hotelmind/contracts'
import type {
  GuestPaginationInput,
  IGuestRepository,
} from '@/core/repositories/guests/guest.repository'
import type { PaginatedResult } from '@/core/repositories/pagination'

export class ListGuestsUseCase {
  constructor(private readonly guest_repository: IGuestRepository) {}

  async execute(
    hotel_id: string,
    pagination: GuestPaginationInput
  ): Promise<PaginatedResult<Guest>> {
    return this.guest_repository.list(hotel_id, {
      ...pagination,
      busca: pagination.busca?.trim() || undefined,
    })
  }
}
