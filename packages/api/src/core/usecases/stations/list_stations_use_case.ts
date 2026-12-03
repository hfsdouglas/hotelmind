import type { StationSummary } from '@hotelmind/contracts'
import type { PaginatedResult } from '@/core/repositories/pagination'
import type {
  IStationRepository,
  StationPaginationInput,
} from '@/core/repositories/stations/station.repository'

export class ListStationsUseCase {
  constructor(private readonly station_repository: IStationRepository) {}

  async execute(
    hotel_id: string,
    pagination: StationPaginationInput
  ): Promise<PaginatedResult<StationSummary>> {
    return this.station_repository.list(hotel_id, {
      ...pagination,
      busca: pagination.busca?.trim() || undefined,
    })
  }
}
