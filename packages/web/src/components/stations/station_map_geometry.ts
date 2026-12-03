import type {
  DiningTableInput,
  DiningTableRotation,
  DiningTableShape,
} from '@hotelmind/contracts'

/**
 * Grid geometry of the station map (RF09). Mirrors the API entity rules:
 * squares and rounds take 2x2 cells, rectangles 4x2 (2x4 rotated); tables
 * must fit inside the map and never overlap. Tables are identified by their
 * index in the list.
 */

type Placed = Pick<
  DiningTableInput,
  'formato' | 'posicao_x' | 'posicao_y' | 'rotacao'
>

export interface Footprint {
  width: number
  height: number
}

export interface GridPosition {
  posicao_x: number
  posicao_y: number
}

export function footprint(
  formato: DiningTableShape,
  rotacao: DiningTableRotation = 0
): Footprint {
  if (formato === 'RETANGULAR') {
    return rotacao === 90 ? { width: 2, height: 4 } : { width: 4, height: 2 }
  }
  return { width: 2, height: 2 }
}

function rect_of(table: Placed) {
  const { width, height } = footprint(table.formato, table.rotacao ?? 0)
  return { x: table.posicao_x, y: table.posicao_y, width, height }
}

/** True when the whole table is inside a `columns` x `rows` map. */
export function fits(table: Placed, columns: number, rows: number): boolean {
  const rect = rect_of(table)
  return (
    rect.x >= 0 &&
    rect.y >= 0 &&
    rect.x + rect.width <= columns &&
    rect.y + rect.height <= rows
  )
}

/** True when two tables share at least one cell (edges may touch). */
export function overlaps(a: Placed, b: Placed): boolean {
  const ra = rect_of(a)
  const rb = rect_of(b)
  return (
    ra.x < rb.x + rb.width &&
    rb.x < ra.x + ra.width &&
    ra.y < rb.y + rb.height &&
    rb.y < ra.y + ra.height
  )
}

export function canPlace(
  table: Placed,
  others: Placed[],
  columns: number,
  rows: number
): boolean {
  return (
    fits(table, columns, rows) && !others.some(other => overlaps(table, other))
  )
}

/** First free top-left cell for the shape, scanning row by row. */
export function findFreeSpot(
  formato: DiningTableShape,
  rotacao: DiningTableRotation,
  tables: Placed[],
  columns: number,
  rows: number
): GridPosition | null {
  for (let posicao_y = 0; posicao_y < rows; posicao_y++) {
    for (let posicao_x = 0; posicao_x < columns; posicao_x++) {
      const candidate = { formato, rotacao, posicao_x, posicao_y }
      if (canPlace(candidate, tables, columns, rows)) {
        return { posicao_x, posicao_y }
      }
    }
  }
  return null
}

function replace_if_valid<T extends Placed>(
  tables: T[],
  index: number,
  next: T,
  columns: number,
  rows: number
): T[] {
  const others = tables.filter((_, i) => i !== index)
  if (!canPlace(next, others, columns, rows)) return tables
  return tables.map((table, i) => (i === index ? next : table))
}

/** Moves the table at `index` by whole cells; invalid moves return `tables`. */
export function moveTable<T extends Placed>(
  tables: T[],
  index: number,
  dx: number,
  dy: number,
  columns: number,
  rows: number
): T[] {
  const current = tables[index]
  if (!current || (dx === 0 && dy === 0)) return tables
  return replace_if_valid(
    tables,
    index,
    {
      ...current,
      posicao_x: current.posicao_x + dx,
      posicao_y: current.posicao_y + dy,
    },
    columns,
    rows
  )
}

/** Toggles the rotation 0 <-> 90 when the rotated table still fits. */
export function rotateTable<T extends Placed>(
  tables: T[],
  index: number,
  columns: number,
  rows: number
): T[] {
  const current = tables[index]
  if (!current) return tables
  const rotacao: DiningTableRotation = (current.rotacao ?? 0) === 90 ? 0 : 90
  return replace_if_valid(tables, index, { ...current, rotacao }, columns, rows)
}
