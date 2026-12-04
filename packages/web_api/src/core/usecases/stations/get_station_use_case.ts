import type { Station } from '@hotelmind/contracts'
import { StationNotFoundError } from '@/core/errors/station_errors'
import type { IStationRepository } from '@/core/repositories/stations/station.repository'

export class GetStationUseCase {
  constructor(private readonly station_repository: IStationRepository) {}

  async execute(hotel_id: string, id: string): Promise<Station> {
    const station = await this.station_repository.find_by_id(hotel_id, id)
    if (!station) throw new StationNotFoundError()
    return station
  }
}
