import type { Station, StationUpdateInput } from '@hotelmind/contracts'
import { normalize_station_input } from '@/core/entities/station'
import {
  StationConflictError,
  StationNotFoundError,
  StationValidationError,
} from '@/core/errors/station_errors'
import type { IStationRepository } from '@/core/repositories/stations/station.repository'

export class UpdateStationUseCase {
  constructor(private readonly station_repository: IStationRepository) {}

  async execute(
    hotel_id: string,
    id: string,
    input: StationUpdateInput
  ): Promise<Station> {
    const current = await this.station_repository.find_by_id(hotel_id, id)
    if (!current) throw new StationNotFoundError()

    const data = normalize_station_input(input)

    const own_ids = new Set(current.mesas.map(mesa => mesa.id))
    const sent_ids = new Set<string>()
    for (const mesa of data.mesas) {
      if (mesa.id === undefined) continue
      if (!own_ids.has(mesa.id) || sent_ids.has(mesa.id)) {
        throw new StationValidationError('Mesa não pertence a esta estação.')
      }
      sent_ids.add(mesa.id)
    }

    const same_name = await this.station_repository.find_by_descricao(
      hotel_id,
      data.descricao
    )
    if (same_name && same_name.id !== id) throw new StationConflictError()

    const updated = await this.station_repository.update_with_tables(
      hotel_id,
      id,
      data
    )
    if (!updated) throw new StationNotFoundError()
    return updated
  }
}
