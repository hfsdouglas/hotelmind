import type { Station, StationInput } from '@hotelmind/contracts'
import { normalize_station_input } from '@/core/entities/station'
import {
  StationConflictError,
  StationValidationError,
} from '@/core/errors/station_errors'
import type { IStationRepository } from '@/core/repositories/stations/station.repository'

export class CreateStationUseCase {
  constructor(private readonly station_repository: IStationRepository) {}

  async execute(hotel_id: string, input: StationInput): Promise<Station> {
    const data = normalize_station_input(input)
    if (data.mesas.some(mesa => mesa.id !== undefined)) {
      throw new StationValidationError(
        'Mesas de uma nova estação não podem ter id.'
      )
    }

    const existing = await this.station_repository.find_by_descricao(
      hotel_id,
      data.descricao
    )
    if (existing) throw new StationConflictError()

    return this.station_repository.create(hotel_id, data)
  }
}
