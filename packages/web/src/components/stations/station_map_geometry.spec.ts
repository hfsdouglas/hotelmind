import type { DiningTableInput } from '@hotelmind/contracts'
import { describe, expect, it } from 'vitest'
import {
  canPlace,
  findFreeSpot,
  fits,
  footprint,
  moveTable,
  overlaps,
  rotateTable,
} from './station_map_geometry'

function table(overrides: Partial<DiningTableInput> = {}): DiningTableInput {
  return {
    identificacao: 'M1',
    lugares: 4,
    formato: 'QUADRADA',
    posicao_x: 0,
    posicao_y: 0,
    rotacao: 0,
    ...overrides,
  }
}

const COLUMNS = 8
const ROWS = 6

describe('station_map_geometry', () => {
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

  describe('fits', () => {
    it('accepts a square touching the bottom-right corner', () => {
      expect(fits(table({ posicao_x: 6, posicao_y: 4 }), COLUMNS, ROWS)).toBe(
        true
      )
    })

    it.each([
      ['past the right edge', table({ posicao_x: 7 })],
      ['past the bottom edge', table({ posicao_y: 5 })],
      ['at a negative column', table({ posicao_x: -1 })],
      ['at a negative row', table({ posicao_y: -1 })],
      [
        'as a rectangle past the right edge',
        table({ formato: 'RETANGULAR', posicao_x: 5 }),
      ],
      [
        'as a rotated rectangle past the bottom edge',
        table({ formato: 'RETANGULAR', rotacao: 90, posicao_y: 3 }),
      ],
    ])('rejects a table %s', (_case, candidate) => {
      expect(fits(candidate, COLUMNS, ROWS)).toBe(false)
    })

    it('treats a missing rotation as 0', () => {
      const { rotacao: _rotacao, ...without_rotation } = table({
        formato: 'RETANGULAR',
        posicao_x: 4,
      })

      expect(fits(without_rotation, COLUMNS, ROWS)).toBe(true)
    })
  })

  describe('overlaps', () => {
    it('is false for tables sharing only an edge', () => {
      expect(overlaps(table(), table({ posicao_x: 2 }))).toBe(false)
      expect(overlaps(table(), table({ posicao_y: 2 }))).toBe(false)
    })

    it('is true for tables sharing one cell', () => {
      expect(overlaps(table(), table({ posicao_x: 1, posicao_y: 1 }))).toBe(
        true
      )
    })

    it('uses the rectangle width and rotated height', () => {
      const rectangle = table({ formato: 'RETANGULAR' })
      const rotated = table({ formato: 'RETANGULAR', rotacao: 90 })

      expect(overlaps(rectangle, table({ posicao_x: 3 }))).toBe(true)
      expect(overlaps(rotated, table({ posicao_x: 2 }))).toBe(false)
      expect(overlaps(rotated, table({ posicao_y: 3 }))).toBe(true)
    })
  })

  describe('canPlace', () => {
    const others = [table({ identificacao: 'A', posicao_x: 2, posicao_y: 2 })]

    it('accepts a free spot inside the map', () => {
      expect(canPlace(table(), others, COLUMNS, ROWS)).toBe(true)
    })

    it('rejects a spot overlapping another table', () => {
      expect(
        canPlace(table({ posicao_x: 3, posicao_y: 3 }), others, COLUMNS, ROWS)
      ).toBe(false)
    })

    it('rejects a spot outside the map', () => {
      expect(canPlace(table({ posicao_x: 7 }), [], COLUMNS, ROWS)).toBe(false)
    })
  })

  describe('findFreeSpot (RF10, CA14)', () => {
    it('returns the top-left cell of an empty map', () => {
      expect(findFreeSpot('QUADRADA', 0, [], COLUMNS, ROWS)).toEqual({
        posicao_x: 0,
        posicao_y: 0,
      })
    })

    it('scans row by row, left to right', () => {
      const tables = [table({ posicao_x: 0 }), table({ posicao_x: 2 })]

      expect(findFreeSpot('QUADRADA', 0, tables, COLUMNS, ROWS)).toEqual({
        posicao_x: 4,
        posicao_y: 0,
      })
    })

    it('skips rows where the rectangle would overlap and finds the next free one', () => {
      const tables = [table({ posicao_x: 2 })]

      expect(findFreeSpot('RETANGULAR', 0, tables, COLUMNS, ROWS)).toEqual({
        posicao_x: 4,
        posicao_y: 0,
      })
      expect(
        findFreeSpot('RETANGULAR', 0, [table({ posicao_x: 3 })], COLUMNS, ROWS)
      ).toEqual({ posicao_x: 0, posicao_y: 2 })
    })

    it('returns null when the map has no free area for the shape', () => {
      const full = Array.from({ length: 12 }, (_, i) =>
        table({
          identificacao: `M${i}`,
          posicao_x: (i % 4) * 2,
          posicao_y: Math.floor(i / 4) * 2,
        })
      )

      expect(findFreeSpot('QUADRADA', 0, full, COLUMNS, ROWS)).toBeNull()
    })
  })

  describe('moveTable (RF10, CA14)', () => {
    const tables = [
      table({ identificacao: 'A', posicao_x: 0, posicao_y: 0 }),
      table({ identificacao: 'B', posicao_x: 4, posicao_y: 0 }),
    ]

    it('moves the table by the given delta', () => {
      const moved = moveTable(tables, 0, 1, 2, COLUMNS, ROWS)

      expect(moved[0]).toMatchObject({ posicao_x: 1, posicao_y: 2 })
      expect(moved[1]).toEqual(tables[1])
    })

    it('does not mutate the original list', () => {
      moveTable(tables, 0, 1, 0, COLUMNS, ROWS)

      expect(tables[0].posicao_x).toBe(0)
    })

    it.each([
      ['left out of the map', -1, 0],
      ['up out of the map', 0, -1],
      ['over another table', 3, 0],
    ])('keeps the position when moving %s', (_case, dx, dy) => {
      const moved = moveTable(tables, 0, dx, dy, COLUMNS, ROWS)

      expect(moved).toEqual(tables)
    })

    it('keeps the position when moving past the right edge', () => {
      const moved = moveTable(tables, 1, 3, 0, COLUMNS, ROWS)

      expect(moved).toEqual(tables)
    })
  })

  describe('rotateTable (RF10, CA14)', () => {
    it('turns a rectangle 4x2 into 2x4 and back', () => {
      const tables = [table({ formato: 'RETANGULAR' })]

      const rotated = rotateTable(tables, 0, COLUMNS, ROWS)
      expect(rotated[0].rotacao).toBe(90)

      const back = rotateTable(rotated, 0, COLUMNS, ROWS)
      expect(back[0].rotacao).toBe(0)
    })

    it('keeps the rotation when the rotated rectangle would leave the map', () => {
      const tables = [table({ formato: 'RETANGULAR', posicao_y: 4 })]

      expect(rotateTable(tables, 0, COLUMNS, ROWS)).toEqual(tables)
    })

    it('keeps the rotation when the rotated rectangle would overlap another table', () => {
      const tables = [
        table({ identificacao: 'R', formato: 'RETANGULAR' }),
        table({ identificacao: 'Q', posicao_x: 0, posicao_y: 2 }),
      ]

      expect(rotateTable(tables, 0, COLUMNS, ROWS)).toEqual(tables)
    })

    it('toggles the rotation of a square without changing its footprint', () => {
      const rotated = rotateTable([table()], 0, COLUMNS, ROWS)

      expect(rotated[0].rotacao).toBe(90)
      expect(rotated[0]).toMatchObject({ posicao_x: 0, posicao_y: 0 })
    })
  })
})
