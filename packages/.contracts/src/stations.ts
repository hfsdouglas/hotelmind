import type { PaginacaoMeta } from './grupos.js'

export type DiningTableShape = 'QUADRADA' | 'REDONDA' | 'RETANGULAR'

export type DiningTableRotation = 0 | 90

/** Table placed on a station map; position is the top-left grid cell. */
export interface DiningTable {
  id: string
  identificacao: string
  lugares: number
  formato: DiningTableShape
  posicao_x: number
  posicao_y: number
  rotacao: DiningTableRotation
}

/** Write shape: tables with `id` are updated, without `id` are created. */
export type DiningTableInput = Omit<DiningTable, 'id' | 'rotacao'> & {
  id?: string
  rotacao?: DiningTableRotation
}

export interface StationSummary {
  id: string
  descricao: string
  mapa_colunas: number
  mapa_linhas: number
  ativa: boolean
  total_mesas: number
  created_at: string
  updated_at: string
}

export interface Station extends StationSummary {
  mesas: DiningTable[]
}

export interface StationInput {
  descricao: string
  mapa_colunas?: number
  mapa_linhas?: number
  mesas?: DiningTableInput[]
}

/** Full replacement: tables missing from `mesas` are removed. */
export type StationUpdateInput = Required<
  Pick<StationInput, 'descricao' | 'mapa_colunas' | 'mapa_linhas'>
> & { mesas: DiningTableInput[] }

export interface StationListParams {
  pagina?: number
  limite?: number
  busca?: string
  ordenar_por?: 'descricao' | 'created_at'
  direcao?: 'asc' | 'desc'
  ativa?: boolean
}

export interface StationListResponse {
  data: StationSummary[]
  meta: PaginacaoMeta
}
