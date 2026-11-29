import {
  StationHasTablesError,
  StationNotFoundError,
} from '@/core/errors/station_errors'
import type { IStationRepository } from '@/core/repositories/stations/station.repository'

export class DeleteStationUseCase {
  constructor(private readonly station_repository: IStationRepository) {}

  async execute(hotel_id: string, id: string): Promise<void> {
    const station = await this.station_repository.find_by_id(hotel_id, id)
    if (!station) throw new StationNotFoundError()

    const tables = await this.station_repository.count_tables(hotel_id, id)
    if (tables > 0) throw new StationHasTablesError(tables)

    await this.station_repository.delete(hotel_id, id)
  }
}
