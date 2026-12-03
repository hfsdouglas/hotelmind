import type { DiningTableInput, StationInput } from '@hotelmind/contracts'
import { describe, expect, it } from 'vitest'
import { StationValidationError } from '@/core/errors/station_errors'
import {
  footprint,
  MAX_TABLES_PER_STATION,
  normalize_station_input,
} from './station'

function make_table(
  overrides: Partial<DiningTableInput> = {}
): DiningTableInput {
  return {
    identificacao: 'M1',
    lugares: 4,
    formato: 'QUADRADA',
    posicao_x: 0,
    posicao_y: 0,
    ...overrides,
  }
}

function make_input(overrides: Partial<StationInput> = {}): StationInput {
  return {
    descricao: 'Restaurante',
    mapa_colunas: 20,
    mapa_linhas: 12,
    mesas: [],
    ...overrides,
  }
}

/** `count` 2x2 tables packed left to right, top to bottom, in a 60x40 map. */
function packed_tables(count: number): DiningTableInput[] {
  return Array.from({ length: count }, (_, index) =>
    make_table({
      identificacao: `M${index + 1}`,
      posicao_x: (index % 30) * 2,
      posicao_y: Math.floor(index / 30) * 2,
    })
  )
}

describe('Station entity', () => {
  describe('footprint (RF09)', () => {
    it.each([
      ['QUADRADA', 0, { width: 2, height: 2 }],
      ['QUADRADA', 90, { width: 2, height: 2 }],
      ['REDONDA', 0, { width: 2, height: 2 }],
      ['REDONDA', 90, { width: 2, height: 2 }],
      ['RETANGULAR', 0, { width: 4, height: 2 }],
      ['RETANGULAR', 90, { width: 2, height: 4 }],
    ] as const)('%s with rotation %i occupies %o', (formato, rotacao, size) => {
      expect(footprint(formato, rotacao)).toEqual(size)
    })
  })

  describe('descricao (RF02, CA02)', () => {
    it('trims the description', () => {
      const station = normalize_station_input(
        make_input({ descricao: '  Bar da Piscina  ' })
      )

      expect(station.descricao).toBe('Bar da Piscina')
    })

    it.each([
      ['empty', ''],
      ['blank', '   '],
      ['longer than 100 characters', 'a'.repeat(101)],
    ])('rejects a %s description', (_case, descricao) => {
      expect(() => normalize_station_input(make_input({ descricao }))).toThrow(
        StationValidationError
      )
    })

    it('accepts a description with exactly 100 characters', () => {
      const station = normalize_station_input(
        make_input({ descricao: 'a'.repeat(100) })
      )

      expect(station.descricao).toHaveLength(100)
    })
  })

  describe('map dimensions (RF02)', () => {
    it('defaults to 20 columns by 12 rows and no tables', () => {
      const station = normalize_station_input({ descricao: 'Restaurante' })

      expect(station.mapa_colunas).toBe(20)
      expect(station.mapa_linhas).toBe(12)
      expect(station.mesas).toEqual([])
    })

    it.each([
      [8, 6],
      [60, 40],
    ])('accepts the boundary dimensions %i x %i', (mapa_colunas, mapa_linhas) => {
      const station = normalize_station_input(
        make_input({ mapa_colunas, mapa_linhas })
      )

      expect(station.mapa_colunas).toBe(mapa_colunas)
      expect(station.mapa_linhas).toBe(mapa_linhas)
    })

    it.each([
      ['columns below 8', { mapa_colunas: 7 }],
      ['columns above 60', { mapa_colunas: 61 }],
      ['rows below 6', { mapa_linhas: 5 }],
      ['rows above 40', { mapa_linhas: 41 }],
      ['fractional columns', { mapa_colunas: 10.5 }],
    ])('rejects %s', (_case, overrides) => {
      expect(() => normalize_station_input(make_input(overrides))).toThrow(
        StationValidationError
      )
    })
  })

  describe('tables (RF08)', () => {
    it('trims the identification and defaults the rotation to 0', () => {
      const station = normalize_station_input(
        make_input({ mesas: [make_table({ identificacao: '  Varanda 3  ' })] })
      )

      expect(station.mesas).toEqual([
        expect.objectContaining({
          identificacao: 'Varanda 3',
          lugares: 4,
          formato: 'QUADRADA',
          posicao_x: 0,
          posicao_y: 0,
          rotacao: 0,
        }),
      ])
    })

    it('keeps the id of an existing table', () => {
      const station = normalize_station_input(
        make_input({ mesas: [make_table({ id: 'table-1' })] })
      )

      expect(station.mesas[0].id).toBe('table-1')
    })

    it.each([
      ['an empty identification', { identificacao: '  ' }],
      ['an identification longer than 20', { identificacao: 'a'.repeat(21) }],
      ['0 seats', { lugares: 0 }],
      ['21 seats', { lugares: 21 }],
      ['fractional seats', { lugares: 2.5 }],
      ['an unknown shape', { formato: 'OVAL' as never }],
      ['a 45 degree rotation', { rotacao: 45 as never }],
      ['a negative column', { posicao_x: -1 }],
      ['a negative row', { posicao_y: -1 }],
      ['a fractional position', { posicao_x: 1.5 }],
    ])('rejects a table with %s (CA05)', (_case, overrides) => {
      expect(() =>
        normalize_station_input(make_input({ mesas: [make_table(overrides)] }))
      ).toThrow(StationValidationError)
    })

    it.each([[1, 20]])('accepts the seat boundaries %i and %i', (min, max) => {
      const station = normalize_station_input(
        make_input({
          mesas: [
            make_table({ identificacao: 'A', lugares: min }),
            make_table({ identificacao: 'B', lugares: max, posicao_x: 2 }),
          ],
        })
      )

      expect(station.mesas.map(m => m.lugares)).toEqual([min, max])
    })

    it('accepts an identification with exactly 20 characters', () => {
      const station = normalize_station_input(
        make_input({ mesas: [make_table({ identificacao: 'a'.repeat(20) })] })
      )

      expect(station.mesas[0].identificacao).toHaveLength(20)
    })
  })

  describe('identification uniqueness (RF08, CA05)', () => {
    it('rejects two tables with the same identification ignoring case and spaces', () => {
      expect(() =>
        normalize_station_input(
          make_input({
            mesas: [
              make_table({ identificacao: 'Varanda' }),
              make_table({ identificacao: ' VARANDA ', posicao_x: 4 }),
            ],
          })
        )
      ).toThrow(StationValidationError)
    })
  })

  describe('map bounds (RF09, CA05, CA06)', () => {
    it('accepts a square table touching the bottom-right corner', () => {
      const station = normalize_station_input(
        make_input({
          mapa_colunas: 8,
          mapa_linhas: 6,
          mesas: [make_table({ posicao_x: 6, posicao_y: 4 })],
        })
      )

      expect(station.mesas).toHaveLength(1)
    })

    it.each([
      ['a square table past the right edge', { posicao_x: 7 }],
      ['a square table past the bottom edge', { posicao_y: 5 }],
      [
        'a rectangular table past the right edge',
        { formato: 'RETANGULAR' as const, posicao_x: 5 },
      ],
      [
        'a rotated rectangular table past the bottom edge',
        { formato: 'RETANGULAR' as const, rotacao: 90 as const, posicao_y: 3 },
      ],
    ])('rejects %s', (_case, overrides) => {
      expect(() =>
        normalize_station_input(
          make_input({
            mapa_colunas: 8,
            mapa_linhas: 6,
            mesas: [make_table(overrides)],
          })
        )
      ).toThrow(StationValidationError)
    })

    it('accepts a rotated rectangular table that fits only vertically', () => {
      const station = normalize_station_input(
        make_input({
          mapa_colunas: 8,
          mapa_linhas: 6,
          mesas: [
            make_table({
              formato: 'RETANGULAR',
              rotacao: 90,
              posicao_x: 6,
              posicao_y: 2,
            }),
          ],
        })
      )

      expect(station.mesas[0].rotacao).toBe(90)
    })

    it('rejects shrinking the map so an existing table falls outside (CA06)', () => {
      const mesas = [make_table({ posicao_x: 18, posicao_y: 10 })]
      expect(normalize_station_input(make_input({ mesas })).mesas).toHaveLength(
        1
      )

      expect(() =>
        normalize_station_input(
          make_input({ mapa_colunas: 19, mapa_linhas: 12, mesas })
        )
      ).toThrow(StationValidationError)
      expect(() =>
        normalize_station_input(
          make_input({ mapa_colunas: 20, mapa_linhas: 11, mesas })
        )
      ).toThrow(StationValidationError)
    })
  })

  describe('overlap (RF09, CA05)', () => {
    it('accepts adjacent tables that share only an edge', () => {
      const station = normalize_station_input(
        make_input({
          mesas: [
            make_table({ identificacao: 'A', posicao_x: 0 }),
            make_table({ identificacao: 'B', posicao_x: 2 }),
            make_table({ identificacao: 'C', posicao_x: 0, posicao_y: 2 }),
          ],
        })
      )

      expect(station.mesas).toHaveLength(3)
    })

    it.each([
      ['two squares sharing one cell', { posicao_x: 1, posicao_y: 1 }],
      ['two squares at the same cell', { posicao_x: 0, posicao_y: 0 }],
      [
        'a round table over a square',
        { formato: 'REDONDA' as const, posicao_x: 1, posicao_y: 0 },
      ],
    ])('rejects %s', (_case, overrides) => {
      expect(() =>
        normalize_station_input(
          make_input({
            mesas: [
              make_table({ identificacao: 'A' }),
              make_table({ identificacao: 'B', ...overrides }),
            ],
          })
        )
      ).toThrow(StationValidationError)
    })

    it('rejects a rectangle whose width reaches a neighbour', () => {
      expect(() =>
        normalize_station_input(
          make_input({
            mesas: [
              make_table({ identificacao: 'R', formato: 'RETANGULAR' }),
              make_table({ identificacao: 'Q', posicao_x: 3 }),
            ],
          })
        )
      ).toThrow(StationValidationError)
    })

    it('accepts a square beside a rectangle once the rectangle is rotated', () => {
      const station = normalize_station_input(
        make_input({
          mesas: [
            make_table({
              identificacao: 'R',
              formato: 'RETANGULAR',
              rotacao: 90,
            }),
            make_table({ identificacao: 'Q', posicao_x: 2 }),
          ],
        })
      )

      expect(station.mesas).toHaveLength(2)
    })

    it('rejects a rotated rectangle whose height reaches a table below', () => {
      expect(() =>
        normalize_station_input(
          make_input({
            mesas: [
              make_table({
                identificacao: 'R',
                formato: 'RETANGULAR',
                rotacao: 90,
              }),
              make_table({ identificacao: 'Q', posicao_y: 3 }),
            ],
          })
        )
      ).toThrow(StationValidationError)
    })
  })

  describe('table limit (RNF02, CA05)', () => {
    it('allows up to 200 tables', () => {
      expect(MAX_TABLES_PER_STATION).toBe(200)

      const station = normalize_station_input(
        make_input({
          mapa_colunas: 60,
          mapa_linhas: 40,
          mesas: packed_tables(200),
        })
      )

      expect(station.mesas).toHaveLength(200)
    })

    it('rejects more than 200 tables', () => {
      expect(() =>
        normalize_station_input(
          make_input({
            mapa_colunas: 60,
            mapa_linhas: 40,
            mesas: packed_tables(201),
          })
        )
      ).toThrow(StationValidationError)
    })
  })
})
