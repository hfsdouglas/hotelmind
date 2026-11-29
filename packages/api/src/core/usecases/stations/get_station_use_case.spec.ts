import { beforeEach, describe, expect, it } from 'vitest'
import { StationNotFoundError } from '@/core/errors/station_errors'
import { InMemoryStationRepository } from '@/core/repositories/stations/in-memory/in_memory_station_repository'
import { GetStationUseCase } from './get_station_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

const table = {
  identificacao: 'Varanda 1',
  lugares: 6,
  formato: 'RETANGULAR' as const,
  posicao_x: 2,
  posicao_y: 3,
  rotacao: 90 as const,
}

describe('GetStationUseCase (CA03)', () => {
  let repo: InMemoryStationRepository
  let sut: GetStationUseCase

  beforeEach(() => {
    repo = new InMemoryStationRepository()
    sut = new GetStationUseCase(repo)
  })

  it('returns the station with all its tables', async () => {
    const created = await repo.create(HOTEL_A, {
      descricao: 'Restaurante',
      mapa_colunas: 20,
      mapa_linhas: 12,
      mesas: [table],
    })

    const station = await sut.execute(HOTEL_A, created.id)

    expect(station).toMatchObject({
      id: created.id,
      descricao: 'Restaurante',
      mapa_colunas: 20,
      mapa_linhas: 12,
      ativa: true,
      total_mesas: 1,
    })
    expect(station.mesas).toEqual([
      expect.objectContaining({ ...table, id: expect.any(String) }),
    ])
  })

  it('throws StationNotFoundError for an unknown id', async () => {
    await expect(sut.execute(HOTEL_A, 'missing')).rejects.toBeInstanceOf(
      StationNotFoundError
    )
  })

  it('throws StationNotFoundError for a station of another hotel', async () => {
    const other = await repo.create(HOTEL_B, {
      descricao: 'Bar',
      mapa_colunas: 20,
      mapa_linhas: 12,
      mesas: [],
    })

    await expect(sut.execute(HOTEL_A, other.id)).rejects.toBeInstanceOf(
      StationNotFoundError
    )
  })
})
