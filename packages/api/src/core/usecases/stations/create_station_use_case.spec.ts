import { beforeEach, describe, expect, it } from 'vitest'
import {
  StationConflictError,
  StationValidationError,
} from '@/core/errors/station_errors'
import { InMemoryStationRepository } from '@/core/repositories/stations/in-memory/in_memory_station_repository'
import { CreateStationUseCase } from './create_station_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

function square(identificacao: string, posicao_x: number) {
  return {
    identificacao,
    lugares: 4,
    formato: 'QUADRADA' as const,
    posicao_x,
    posicao_y: 0,
  }
}

describe('CreateStationUseCase (CA02)', () => {
  let repo: InMemoryStationRepository
  let sut: CreateStationUseCase

  beforeEach(() => {
    repo = new InMemoryStationRepository()
    sut = new CreateStationUseCase(repo)
  })

  it('creates an active station with the default 20x12 map', async () => {
    const station = await sut.execute(HOTEL_A, { descricao: '  Restaurante  ' })

    expect(station).toMatchObject({
      descricao: 'Restaurante',
      mapa_colunas: 20,
      mapa_linhas: 12,
      ativa: true,
      total_mesas: 0,
      mesas: [],
    })
    expect(await repo.find_by_id(HOTEL_A, station.id)).not.toBeNull()
  })

  it('creates the tables together with the station', async () => {
    const station = await sut.execute(HOTEL_A, {
      descricao: 'Restaurante',
      mapa_colunas: 30,
      mapa_linhas: 15,
      mesas: [square('M1', 0), square('M2', 2)],
    })

    expect(station.mapa_colunas).toBe(30)
    expect(station.mapa_linhas).toBe(15)
    expect(station.total_mesas).toBe(2)
    expect(station.mesas.map(m => m.identificacao).sort()).toEqual(['M1', 'M2'])
    expect(station.mesas.every(m => typeof m.id === 'string')).toBe(true)
    expect(station.mesas.every(m => m.rotacao === 0)).toBe(true)
  })

  it('throws StationConflictError for a description already used ignoring case', async () => {
    await sut.execute(HOTEL_A, { descricao: 'Bar' })

    await expect(
      sut.execute(HOTEL_A, { descricao: ' bar ' })
    ).rejects.toBeInstanceOf(StationConflictError)
  })

  it('allows the same description in another hotel (tenancy)', async () => {
    await sut.execute(HOTEL_B, { descricao: 'Bar' })

    const station = await sut.execute(HOTEL_A, { descricao: 'Bar' })

    expect(station.descricao).toBe('Bar')
    expect(await repo.find_by_id(HOTEL_A, station.id)).not.toBeNull()
    expect(await repo.find_by_id(HOTEL_B, station.id)).toBeNull()
  })

  it.each([
    ['an empty description', { descricao: '' }],
    ['a description longer than 100', { descricao: 'a'.repeat(101) }],
    ['overlapping tables', { mesas: [square('M1', 0), square('M2', 1)] }],
    ['a table outside the map', { mesas: [square('M1', 19)] }],
    [
      'duplicated table identifications',
      { mesas: [square('Mesa', 0), square('MESA', 2)] },
    ],
  ])('throws StationValidationError for %s and creates nothing', async (_case, overrides) => {
    await expect(
      sut.execute(HOTEL_A, { descricao: 'Restaurante', ...overrides })
    ).rejects.toBeInstanceOf(StationValidationError)

    const { meta } = await repo.list(HOTEL_A, { pagina: 1, limite: 50 })
    expect(meta.total).toBe(0)
  })

  it('throws StationValidationError when a new table carries an id', async () => {
    await expect(
      sut.execute(HOTEL_A, {
        descricao: 'Restaurante',
        mesas: [{ ...square('M1', 0), id: 'foreign-table' }],
      })
    ).rejects.toBeInstanceOf(StationValidationError)
  })
})
