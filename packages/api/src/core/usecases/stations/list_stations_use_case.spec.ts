import { beforeEach, describe, expect, it } from 'vitest'
import { InMemoryStationRepository } from '@/core/repositories/stations/in-memory/in_memory_station_repository'
import { ListStationsUseCase } from './list_stations_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

function square(identificacao: string, posicao_x: number) {
  return {
    identificacao,
    lugares: 4,
    formato: 'QUADRADA' as const,
    posicao_x,
    posicao_y: 0,
    rotacao: 0 as const,
  }
}

function station(descricao: string, mesas = [] as ReturnType<typeof square>[]) {
  return { descricao, mapa_colunas: 20, mapa_linhas: 12, mesas }
}

describe('ListStationsUseCase (CA01)', () => {
  let repo: InMemoryStationRepository
  let sut: ListStationsUseCase

  beforeEach(async () => {
    repo = new InMemoryStationRepository()
    sut = new ListStationsUseCase(repo)

    await repo.create(
      HOTEL_A,
      station('Restaurante', [square('M1', 0), square('M2', 2)])
    )
    const bar = await repo.create(HOTEL_A, station('Bar da Piscina'))
    await repo.set_active(HOTEL_A, bar.id, false)
    await repo.create(HOTEL_A, station('Lounge'))
    await repo.create(HOTEL_B, station('Restaurante Outro Hotel'))
  })

  it('returns only the stations of the given hotel with the pagination meta', async () => {
    const result = await sut.execute(HOTEL_A, { pagina: 1, limite: 50 })

    expect(result.data.map(s => s.descricao).sort()).toEqual([
      'Bar da Piscina',
      'Lounge',
      'Restaurante',
    ])
    expect(result.meta).toEqual({
      pagina: 1,
      limite: 50,
      total: 3,
      ultima_pagina: 1,
    })
  })

  it('reports the table count of each station', async () => {
    const result = await sut.execute(HOTEL_A, { pagina: 1, limite: 50 })

    const by_name = Object.fromEntries(
      result.data.map(s => [s.descricao, s.total_mesas])
    )
    expect(by_name).toEqual({
      Restaurante: 2,
      'Bar da Piscina': 0,
      Lounge: 0,
    })
  })

  it('searches the description ignoring case', async () => {
    const result = await sut.execute(HOTEL_A, {
      pagina: 1,
      limite: 50,
      busca: 'PISCINA',
    })

    expect(result.data.map(s => s.descricao)).toEqual(['Bar da Piscina'])
    expect(result.meta.total).toBe(1)
  })

  it('never returns a station of another hotel through the search', async () => {
    const result = await sut.execute(HOTEL_A, {
      pagina: 1,
      limite: 50,
      busca: 'outro hotel',
    })

    expect(result.data).toEqual([])
    expect(result.meta.total).toBe(0)
  })

  it('lists the other hotel stations only for that hotel', async () => {
    const result = await sut.execute(HOTEL_B, { pagina: 1, limite: 50 })

    expect(result.data.map(s => s.descricao)).toEqual([
      'Restaurante Outro Hotel',
    ])
  })

  it.each([
    [true, ['Lounge', 'Restaurante']],
    [false, ['Bar da Piscina']],
  ])('filters by ativa = %s', async (ativa, expected) => {
    const result = await sut.execute(HOTEL_A, { pagina: 1, limite: 50, ativa })

    expect(result.data.map(s => s.descricao).sort()).toEqual(expected)
  })

  it('sorts by description in the requested direction', async () => {
    const asc = await sut.execute(HOTEL_A, {
      pagina: 1,
      limite: 50,
      ordenar_por: 'descricao',
      direcao: 'asc',
    })
    const desc = await sut.execute(HOTEL_A, {
      pagina: 1,
      limite: 50,
      ordenar_por: 'descricao',
      direcao: 'desc',
    })

    expect(asc.data.map(s => s.descricao)).toEqual([
      'Bar da Piscina',
      'Lounge',
      'Restaurante',
    ])
    expect(desc.data.map(s => s.descricao)).toEqual([
      'Restaurante',
      'Lounge',
      'Bar da Piscina',
    ])
  })

  it('paginates the results', async () => {
    const result = await sut.execute(HOTEL_A, {
      pagina: 2,
      limite: 2,
      ordenar_por: 'descricao',
      direcao: 'asc',
    })

    expect(result.data.map(s => s.descricao)).toEqual(['Restaurante'])
    expect(result.meta).toEqual({
      pagina: 2,
      limite: 2,
      total: 3,
      ultima_pagina: 2,
    })
  })
})
