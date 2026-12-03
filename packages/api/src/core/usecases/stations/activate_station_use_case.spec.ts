import { beforeEach, describe, expect, it } from 'vitest'
import { StationNotFoundError } from '@/core/errors/station_errors'
import { InMemoryStationRepository } from '@/core/repositories/stations/in-memory/in_memory_station_repository'
import { ActivateStationUseCase } from './activate_station_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

const data = { descricao: 'Bar', mapa_colunas: 20, mapa_linhas: 12, mesas: [] }

describe('ActivateStationUseCase (CA07)', () => {
  let repo: InMemoryStationRepository
  let sut: ActivateStationUseCase

  beforeEach(() => {
    repo = new InMemoryStationRepository()
    sut = new ActivateStationUseCase(repo)
  })

  it('activates an inactive station', async () => {
    const station = await repo.create(HOTEL_A, data)
    await repo.set_active(HOTEL_A, station.id, false)

    const result = await sut.execute(HOTEL_A, station.id)

    expect(result.ativa).toBe(true)
    expect((await repo.find_by_id(HOTEL_A, station.id))?.ativa).toBe(true)
  })

  it('is idempotent on an active station', async () => {
    const station = await repo.create(HOTEL_A, data)

    const result = await sut.execute(HOTEL_A, station.id)

    expect(result.ativa).toBe(true)
  })

  it('throws StationNotFoundError for a station of another hotel and keeps it inactive', async () => {
    const foreign = await repo.create(HOTEL_B, data)
    await repo.set_active(HOTEL_B, foreign.id, false)

    await expect(sut.execute(HOTEL_A, foreign.id)).rejects.toBeInstanceOf(
      StationNotFoundError
    )
    expect((await repo.find_by_id(HOTEL_B, foreign.id))?.ativa).toBe(false)
  })

  it('throws StationNotFoundError for an unknown id', async () => {
    await expect(sut.execute(HOTEL_A, 'missing')).rejects.toBeInstanceOf(
      StationNotFoundError
    )
  })
})
