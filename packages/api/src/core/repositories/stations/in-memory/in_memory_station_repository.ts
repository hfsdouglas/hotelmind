import { randomUUID } from 'node:crypto'
import type { DiningTable, Station, StationSummary } from '@hotelmind/contracts'
import type { StationData, StationTableData } from '@/core/entities/station'
import { StationValidationError } from '@/core/errors/station_errors'
import type { PaginatedResult } from '@/core/repositories/pagination'
import type {
  IStationRepository,
  StationPaginationInput,
} from '@/core/repositories/stations/station.repository'

type StoredStation = Omit<Station, 'total_mesas'> & { hotel_id: string }

function to_table(data: StationTableData, id: string): DiningTable {
  return {
    id,
    identificacao: data.identificacao,
    lugares: data.lugares,
    formato: data.formato,
    posicao_x: data.posicao_x,
    posicao_y: data.posicao_y,
    rotacao: data.rotacao,
  }
}

function to_summary(stored: StoredStation): StationSummary {
  return {
    id: stored.id,
    descricao: stored.descricao,
    mapa_colunas: stored.mapa_colunas,
    mapa_linhas: stored.mapa_linhas,
    ativa: stored.ativa,
    total_mesas: stored.mesas.length,
    created_at: stored.created_at,
    updated_at: stored.updated_at,
  }
}

function to_station(stored: StoredStation): Station {
  return {
    ...to_summary(stored),
    mesas: stored.mesas.map(mesa => ({ ...mesa })),
  }
}

export class InMemoryStationRepository implements IStationRepository {
  private stations: StoredStation[] = []

  private find(hotel_id: string, id: string): StoredStation | undefined {
    return this.stations.find(s => s.hotel_id === hotel_id && s.id === id)
  }

  async list(
    hotel_id: string,
    pagination: StationPaginationInput
  ): Promise<PaginatedResult<StationSummary>> {
    const {
      pagina,
      limite,
      busca,
      ativa,
      ordenar_por = 'descricao',
      direcao = 'asc',
    } = pagination

    let filtered = this.stations.filter(s => s.hotel_id === hotel_id)
    const term = busca?.trim().toLowerCase()
    if (term) {
      filtered = filtered.filter(s => s.descricao.toLowerCase().includes(term))
    }
    if (ativa !== undefined) {
      filtered = filtered.filter(s => s.ativa === ativa)
    }

    const factor = direcao === 'desc' ? -1 : 1
    const sorted = [...filtered].sort(
      (a, b) =>
        factor * a[ordenar_por].localeCompare(b[ordenar_por], 'pt-BR') ||
        a.id.localeCompare(b.id)
    )

    const total = sorted.length
    const start = (pagina - 1) * limite
    return {
      data: sorted.slice(start, start + limite).map(to_summary),
      meta: {
        pagina,
        limite,
        total,
        ultima_pagina: Math.max(1, Math.ceil(total / limite)),
      },
    }
  }

  async find_by_id(hotel_id: string, id: string): Promise<Station | null> {
    const stored = this.find(hotel_id, id)
    return stored ? to_station(stored) : null
  }

  async find_by_descricao(
    hotel_id: string,
    descricao: string
  ): Promise<StationSummary | null> {
    const key = descricao.toLowerCase()
    const stored = this.stations.find(
      s => s.hotel_id === hotel_id && s.descricao.toLowerCase() === key
    )
    return stored ? to_summary(stored) : null
  }

  async create(hotel_id: string, data: StationData): Promise<Station> {
    const now = new Date().toISOString()
    const stored: StoredStation = {
      id: randomUUID(),
      hotel_id,
      descricao: data.descricao,
      mapa_colunas: data.mapa_colunas,
      mapa_linhas: data.mapa_linhas,
      ativa: true,
      mesas: data.mesas.map(mesa => to_table(mesa, randomUUID())),
      created_at: now,
      updated_at: now,
    }
    this.stations.push(stored)
    return to_station(stored)
  }

  async update_with_tables(
    hotel_id: string,
    id: string,
    data: StationData
  ): Promise<Station | null> {
    const stored = this.find(hotel_id, id)
    if (!stored) return null

    const own_ids = new Set(stored.mesas.map(mesa => mesa.id))
    if (
      data.mesas.some(mesa => mesa.id !== undefined && !own_ids.has(mesa.id))
    ) {
      throw new StationValidationError('Mesa não pertence a esta estação.')
    }

    stored.descricao = data.descricao
    stored.mapa_colunas = data.mapa_colunas
    stored.mapa_linhas = data.mapa_linhas
    stored.mesas = data.mesas.map(mesa =>
      to_table(mesa, mesa.id ?? randomUUID())
    )
    stored.updated_at = new Date().toISOString()
    return to_station(stored)
  }

  async set_active(
    hotel_id: string,
    id: string,
    ativa: boolean
  ): Promise<Station | null> {
    const stored = this.find(hotel_id, id)
    if (!stored) return null
    stored.ativa = ativa
    stored.updated_at = new Date().toISOString()
    return to_station(stored)
  }

  async count_tables(hotel_id: string, id: string): Promise<number> {
    return this.find(hotel_id, id)?.mesas.length ?? 0
  }

  async delete(hotel_id: string, id: string): Promise<void> {
    this.stations = this.stations.filter(
      s => !(s.hotel_id === hotel_id && s.id === id)
    )
  }
}
