import type {
  DiningTableInput,
  DiningTableRotation,
  DiningTableShape,
  StationInput,
} from '@hotelmind/contracts'
import { StationValidationError } from '@/core/errors/station_errors'

export const DINING_TABLE_SHAPES: readonly DiningTableShape[] = [
  'QUADRADA',
  'REDONDA',
  'RETANGULAR',
]
export const DINING_TABLE_ROTATIONS: readonly DiningTableRotation[] = [0, 90]

export const MAX_TABLES_PER_STATION = 200
export const DEFAULT_MAP_COLUMNS = 20
export const DEFAULT_MAP_ROWS = 12
export const MAP_COLUMNS_RANGE = { min: 8, max: 60 } as const
export const MAP_ROWS_RANGE = { min: 6, max: 40 } as const
export const SEATS_RANGE = { min: 1, max: 20 } as const
export const DESCRIPTION_MAX_LENGTH = 100
export const IDENTIFICATION_MAX_LENGTH = 20

/** A validated table: rotation resolved, `id` kept when present. */
export type StationTableData = Omit<DiningTableInput, 'rotacao'> & {
  rotacao: DiningTableRotation
}

/** Validated station aggregate ready to be persisted. */
export interface StationData {
  descricao: string
  mapa_colunas: number
  mapa_linhas: number
  mesas: StationTableData[]
}

export interface Footprint {
  width: number
  height: number
}

/** Grid cells occupied by a table (width x height). */
export function footprint(
  formato: DiningTableShape,
  rotacao: DiningTableRotation
): Footprint {
  if (formato === 'RETANGULAR') {
    return rotacao === 90 ? { width: 2, height: 4 } : { width: 4, height: 2 }
  }
  return { width: 2, height: 2 }
}

function is_int_in(value: unknown, min: number, max: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  )
}

function normalize_description(value: unknown): string {
  const descricao = typeof value === 'string' ? value.trim() : ''
  if (descricao.length < 1 || descricao.length > DESCRIPTION_MAX_LENGTH) {
    throw new StationValidationError(
      `Descrição deve ter entre 1 e ${DESCRIPTION_MAX_LENGTH} caracteres.`
    )
  }
  return descricao
}

function normalize_dimension(
  value: number | undefined,
  fallback: number,
  range: { min: number; max: number },
  label: string
): number {
  const resolved = value ?? fallback
  if (!is_int_in(resolved, range.min, range.max)) {
    throw new StationValidationError(
      `${label} do mapa deve ser um inteiro entre ${range.min} e ${range.max}.`
    )
  }
  return resolved
}

function normalize_table(table: DiningTableInput): StationTableData {
  const identificacao =
    typeof table.identificacao === 'string' ? table.identificacao.trim() : ''
  if (
    identificacao.length < 1 ||
    identificacao.length > IDENTIFICATION_MAX_LENGTH
  ) {
    throw new StationValidationError(
      `Identificação da mesa deve ter entre 1 e ${IDENTIFICATION_MAX_LENGTH} caracteres.`
    )
  }
  if (!is_int_in(table.lugares, SEATS_RANGE.min, SEATS_RANGE.max)) {
    throw new StationValidationError(
      `Mesa ${identificacao}: lugares deve ser um inteiro entre ${SEATS_RANGE.min} e ${SEATS_RANGE.max}.`
    )
  }
  if (!DINING_TABLE_SHAPES.includes(table.formato)) {
    throw new StationValidationError(`Mesa ${identificacao}: formato inválido.`)
  }
  const rotacao = table.rotacao ?? 0
  if (!DINING_TABLE_ROTATIONS.includes(rotacao)) {
    throw new StationValidationError(
      `Mesa ${identificacao}: rotação deve ser 0 ou 90.`
    )
  }
  if (
    !is_int_in(table.posicao_x, 0, Number.MAX_SAFE_INTEGER) ||
    !is_int_in(table.posicao_y, 0, Number.MAX_SAFE_INTEGER)
  ) {
    throw new StationValidationError(
      `Mesa ${identificacao}: posição deve ser um inteiro maior ou igual a 0.`
    )
  }

  const normalized: StationTableData = {
    identificacao,
    lugares: table.lugares,
    formato: table.formato,
    posicao_x: table.posicao_x,
    posicao_y: table.posicao_y,
    rotacao,
  }
  if (table.id !== undefined) normalized.id = table.id
  return normalized
}

interface Rect {
  x: number
  y: number
  width: number
  height: number
}

function rect_of(table: StationTableData): Rect {
  const { width, height } = footprint(table.formato, table.rotacao)
  return { x: table.posicao_x, y: table.posicao_y, width, height }
}

function rects_overlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  )
}

function assert_layout(
  mesas: StationTableData[],
  mapa_colunas: number,
  mapa_linhas: number
): void {
  const identifications = new Set<string>()
  const rects: Rect[] = []

  for (const mesa of mesas) {
    const key = mesa.identificacao.toLocaleLowerCase('pt-BR')
    if (identifications.has(key)) {
      throw new StationValidationError(
        `Já existe uma mesa com a identificação "${mesa.identificacao}" nesta estação.`
      )
    }
    identifications.add(key)

    const rect = rect_of(mesa)
    if (
      rect.x + rect.width > mapa_colunas ||
      rect.y + rect.height > mapa_linhas
    ) {
      throw new StationValidationError(
        `Mesa ${mesa.identificacao} fica fora do mapa.`
      )
    }
    if (rects.some(other => rects_overlap(rect, other))) {
      throw new StationValidationError(
        `Mesa ${mesa.identificacao} sobrepõe outra mesa.`
      )
    }
    rects.push(rect)
  }
}

/**
 * Validates and normalizes a station with its full table set: trims texts,
 * applies the 20x12 / rotation 0 defaults and checks bounds, overlap,
 * identification uniqueness and the table limit.
 */
export function normalize_station_input(input: StationInput): StationData {
  const descricao = normalize_description(input.descricao)
  const mapa_colunas = normalize_dimension(
    input.mapa_colunas,
    DEFAULT_MAP_COLUMNS,
    MAP_COLUMNS_RANGE,
    'Colunas'
  )
  const mapa_linhas = normalize_dimension(
    input.mapa_linhas,
    DEFAULT_MAP_ROWS,
    MAP_ROWS_RANGE,
    'Linhas'
  )

  const raw_tables = input.mesas ?? []
  if (raw_tables.length > MAX_TABLES_PER_STATION) {
    throw new StationValidationError(
      `Uma estação pode ter no máximo ${MAX_TABLES_PER_STATION} mesas.`
    )
  }

  const mesas = raw_tables.map(normalize_table)
  assert_layout(mesas, mapa_colunas, mapa_linhas)

  return { descricao, mapa_colunas, mapa_linhas, mesas }
}
