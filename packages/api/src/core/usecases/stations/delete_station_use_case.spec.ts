import { beforeEach, describe, expect, it } from 'vitest'
import {
  StationHasTablesError,
  StationNotFoundError,
} from '@/core/errors/station_errors'
import { InMemoryStationRepository } from '@/core/repositories/stations/in-memory/in_memory_station_repository'
import { DeleteStationUseCase } from './delete_station_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

const table = {
  identificacao: 'M1',
  lugares: 4,
  formato: 'QUADRADA' as const,
  posicao_x: 0,
  posicao_y: 0,
  rotacao: 0 as const,
}

function data(mesas: (typeof table)[] = []) {
  return { descricao: 'Bar', mapa_colunas: 20, mapa_linhas: 12, mesas }
}

describe('DeleteStationUseCase (CA08)', () => {
  let repo: InMemoryStationRepository
  let sut: DeleteStationUseCase

  beforeEach(() => {
    repo = new InMemoryStationRepository()
    sut = new DeleteStationUseCase(repo)
  })

  it('deletes a station without tables', async () => {
    const station = await repo.create(HOTEL_A, data())

    await sut.execute(HOTEL_A, station.id)

    expect(await repo.find_by_id(HOTEL_A, station.id)).toBeNull()
  })

  it('throws StationHasTablesError guiding to remove the tables or deactivate, and keeps the station', async () => {
    const station = await repo.create(HOTEL_A, data([table]))

    const error = await sut.execute(HOTEL_A, station.id).catch(e => e)

    expect(error).toBeInstanceOf(StationHasTablesError)
    expect(error.message).toMatch(/mesas/i)
    expect(error.message).toMatch(/desativ/i)
    expect(await repo.find_by_id(HOTEL_A, station.id)).not.toBeNull()
  })

  it('throws StationNotFoundError for a station of another hotel and keeps it (CA09)', async () => {
    const foreign = await repo.create(HOTEL_B, data())

    await expect(sut.execute(HOTEL_A, foreign.id)).rejects.toBeInstanceOf(
      StationNotFoundError
    )
    expect(await repo.find_by_id(HOTEL_B, foreign.id)).not.toBeNull()
  })

  it('throws StationNotFoundError for an unknown id', async () => {
    await expect(sut.execute(HOTEL_A, 'missing')).rejects.toBeInstanceOf(
      StationNotFoundError
    )
  })
})
