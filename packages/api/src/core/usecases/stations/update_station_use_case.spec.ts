import { beforeEach, describe, expect, it } from 'vitest'
import {
  StationConflictError,
  StationNotFoundError,
  StationValidationError,
} from '@/core/errors/station_errors'
import { InMemoryStationRepository } from '@/core/repositories/stations/in-memory/in_memory_station_repository'
import { UpdateStationUseCase } from './update_station_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

function square(identificacao: string, posicao_x: number, posicao_y = 0) {
  return {
    identificacao,
    lugares: 4,
    formato: 'QUADRADA' as const,
    posicao_x,
    posicao_y,
    rotacao: 0 as const,
  }
}

describe('UpdateStationUseCase (CA04, CA05, CA06)', () => {
  let repo: InMemoryStationRepository
  let sut: UpdateStationUseCase

  async function seed(hotel_id: string, descricao: string) {
    return repo.create(hotel_id, {
      descricao,
      mapa_colunas: 20,
      mapa_linhas: 12,
      mesas: [square('M1', 0), square('M2', 2), square('M3', 4)],
    })
  }

  function table_id(
    station: Awaited<ReturnType<typeof seed>>,
    identificacao: string
  ) {
    const found = station.mesas.find(m => m.identificacao === identificacao)
    if (!found) throw new Error(`table ${identificacao} not seeded`)
    return found.id
  }

  beforeEach(() => {
    repo = new InMemoryStationRepository()
    sut = new UpdateStationUseCase(repo)
  })

  it('updates the description and dimensions', async () => {
    const station = await seed(HOTEL_A, 'Restaurante')

    const updated = await sut.execute(HOTEL_A, station.id, {
      descricao: '  Restaurante Principal ',
      mapa_colunas: 30,
      mapa_linhas: 20,
      mesas: station.mesas,
    })

    expect(updated).toMatchObject({
      id: station.id,
      descricao: 'Restaurante Principal',
      mapa_colunas: 30,
      mapa_linhas: 20,
      total_mesas: 3,
    })
  })

  it('replaces the table set: updates tables with id, creates without id, removes the absent ones', async () => {
    const station = await seed(HOTEL_A, 'Restaurante')
    const m1 = table_id(station, 'M1')

    const updated = await sut.execute(HOTEL_A, station.id, {
      descricao: 'Restaurante',
      mapa_colunas: 20,
      mapa_linhas: 12,
      mesas: [
        { ...square('M1 Varanda', 10, 5), id: m1, lugares: 8 },
        square('Nova', 0, 8),
      ],
    })

    expect(updated.total_mesas).toBe(2)
    expect(updated.mesas).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: m1,
          identificacao: 'M1 Varanda',
          lugares: 8,
          posicao_x: 10,
          posicao_y: 5,
        }),
        expect.objectContaining({ identificacao: 'Nova', posicao_y: 8 }),
      ])
    )
    const stored = await repo.find_by_id(HOTEL_A, station.id)
    expect(stored?.mesas.map(m => m.identificacao).sort()).toEqual([
      'M1 Varanda',
      'Nova',
    ])
  })

  it('removes every table when the set is empty', async () => {
    const station = await seed(HOTEL_A, 'Restaurante')

    const updated = await sut.execute(HOTEL_A, station.id, {
      descricao: 'Restaurante',
      mapa_colunas: 20,
      mapa_linhas: 12,
      mesas: [],
    })

    expect(updated.mesas).toEqual([])
    expect(await repo.count_tables(HOTEL_A, station.id)).toBe(0)
  })

  it('keeps its own description changing only the case', async () => {
    const station = await seed(HOTEL_A, 'Restaurante')

    const updated = await sut.execute(HOTEL_A, station.id, {
      descricao: 'RESTAURANTE',
      mapa_colunas: 20,
      mapa_linhas: 12,
      mesas: station.mesas,
    })

    expect(updated.descricao).toBe('RESTAURANTE')
  })

  it('throws StationConflictError for the description of another station ignoring case', async () => {
    await seed(HOTEL_A, 'Bar')
    const station = await seed(HOTEL_A, 'Restaurante')

    await expect(
      sut.execute(HOTEL_A, station.id, {
        descricao: 'bar',
        mapa_colunas: 20,
        mapa_linhas: 12,
        mesas: station.mesas,
      })
    ).rejects.toBeInstanceOf(StationConflictError)
    expect((await repo.find_by_id(HOTEL_A, station.id))?.descricao).toBe(
      'Restaurante'
    )
  })

  it('allows the description used by a station of another hotel', async () => {
    await seed(HOTEL_B, 'Bar')
    const station = await seed(HOTEL_A, 'Restaurante')

    const updated = await sut.execute(HOTEL_A, station.id, {
      descricao: 'Bar',
      mapa_colunas: 20,
      mapa_linhas: 12,
      mesas: station.mesas,
    })

    expect(updated.descricao).toBe('Bar')
  })

  it('throws StationValidationError when shrinking the map leaves a table outside and changes nothing (CA06)', async () => {
    const station = await seed(HOTEL_A, 'Restaurante')

    await expect(
      sut.execute(HOTEL_A, station.id, {
        descricao: 'Restaurante Menor',
        mapa_colunas: 8,
        mapa_linhas: 6,
        mesas: [...station.mesas, square('Canto', 10, 0)],
      })
    ).rejects.toBeInstanceOf(StationValidationError)

    const stored = await repo.find_by_id(HOTEL_A, station.id)
    expect(stored).toMatchObject({
      descricao: 'Restaurante',
      mapa_colunas: 20,
      mapa_linhas: 12,
      total_mesas: 3,
    })
  })

  it('changes nothing when the new layout has overlapping tables (CA04)', async () => {
    const station = await seed(HOTEL_A, 'Restaurante')
    const before = await repo.find_by_id(HOTEL_A, station.id)

    await expect(
      sut.execute(HOTEL_A, station.id, {
        descricao: 'Outro Nome',
        mapa_colunas: 20,
        mapa_linhas: 12,
        mesas: [
          { ...square('M1', 0), id: table_id(station, 'M1') },
          square('Nova', 1, 1),
        ],
      })
    ).rejects.toBeInstanceOf(StationValidationError)

    expect(await repo.find_by_id(HOTEL_A, station.id)).toEqual(before)
  })

  it('throws StationValidationError for a table id of another station of the same hotel', async () => {
    const bar = await seed(HOTEL_A, 'Bar')
    const station = await seed(HOTEL_A, 'Restaurante')

    await expect(
      sut.execute(HOTEL_A, station.id, {
        descricao: 'Restaurante',
        mapa_colunas: 20,
        mapa_linhas: 12,
        mesas: [{ ...square('Roubada', 10, 5), id: table_id(bar, 'M1') }],
      })
    ).rejects.toBeInstanceOf(StationValidationError)
    expect(await repo.count_tables(HOTEL_A, bar.id)).toBe(3)
    expect(await repo.count_tables(HOTEL_A, station.id)).toBe(3)
  })

  it('throws StationValidationError for a table id of another hotel and leaves it untouched (CA09)', async () => {
    const foreign = await seed(HOTEL_B, 'Bar Hotel B')
    const station = await seed(HOTEL_A, 'Restaurante')
    const foreign_table = table_id(foreign, 'M1')

    await expect(
      sut.execute(HOTEL_A, station.id, {
        descricao: 'Restaurante',
        mapa_colunas: 20,
        mapa_linhas: 12,
        mesas: [{ ...square('Roubada', 10, 5), id: foreign_table }],
      })
    ).rejects.toBeInstanceOf(StationValidationError)

    const stored_foreign = await repo.find_by_id(HOTEL_B, foreign.id)
    expect(stored_foreign?.mesas).toEqual(foreign.mesas)
  })

  it('throws StationNotFoundError for a station of another hotel and changes nothing (CA09)', async () => {
    const foreign = await seed(HOTEL_B, 'Bar Hotel B')

    await expect(
      sut.execute(HOTEL_A, foreign.id, {
        descricao: 'Invadida',
        mapa_colunas: 20,
        mapa_linhas: 12,
        mesas: [],
      })
    ).rejects.toBeInstanceOf(StationNotFoundError)

    const stored = await repo.find_by_id(HOTEL_B, foreign.id)
    expect(stored?.descricao).toBe('Bar Hotel B')
    expect(stored?.total_mesas).toBe(3)
  })

  it('throws StationNotFoundError for an unknown id', async () => {
    await expect(
      sut.execute(HOTEL_A, 'missing', {
        descricao: 'Qualquer',
        mapa_colunas: 20,
        mapa_linhas: 12,
        mesas: [],
      })
    ).rejects.toBeInstanceOf(StationNotFoundError)
  })
})
