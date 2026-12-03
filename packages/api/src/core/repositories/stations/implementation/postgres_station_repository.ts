import type {
  DiningTable,
  DiningTableRotation,
  Station,
  StationSummary,
} from '@hotelmind/contracts'
import type { Estacao, Mesa, Prisma } from '@prisma/client'
import type { StationData, StationTableData } from '@/core/entities/station'
import {
  StationConflictError,
  StationValidationError,
} from '@/core/errors/station_errors'
import type { PaginatedResult } from '@/core/repositories/pagination'
import type {
  IStationRepository,
  StationPaginationInput,
} from '@/core/repositories/stations/station.repository'
import type { DB } from '@/lib/prisma'

type EstacaoWithCount = Estacao & { _count: { mesas: number } }

/** Prefix of the temporary identification used while swapping names. */
const SWAP_PREFIX = '\u0001'

function map_table(row: Mesa): DiningTable {
  return {
    id: row.id,
    identificacao: row.identificacao,
    lugares: row.lugares,
    formato: row.formato,
    posicao_x: row.posicao_x,
    posicao_y: row.posicao_y,
    rotacao: row.rotacao as DiningTableRotation,
  }
}

function map_summary(row: EstacaoWithCount): StationSummary {
  return {
    id: row.id,
    descricao: row.descricao,
    mapa_colunas: row.mapa_colunas,
    mapa_linhas: row.mapa_linhas,
    ativa: row.ativa,
    total_mesas: row._count.mesas,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  }
}

function map_station(row: Estacao & { mesas: Mesa[] }): Station {
  return {
    ...map_summary({ ...row, _count: { mesas: row.mesas.length } }),
    mesas: row.mesas.map(map_table),
  }
}

function table_fields(table: StationTableData) {
  return {
    identificacao: table.identificacao,
    lugares: table.lugares,
    formato: table.formato,
    posicao_x: table.posicao_x,
    posicao_y: table.posicao_y,
    rotacao: table.rotacao,
  }
}

function is_unique_violation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: string }).code === 'P2002'
  )
}

const WITH_TABLES = {
  mesas: { orderBy: [{ posicao_y: 'asc' }, { posicao_x: 'asc' }] },
} satisfies Prisma.EstacaoInclude

export class PostgresStationRepository implements IStationRepository {
  constructor(private readonly db: DB) {}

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

    const where: Prisma.EstacaoWhereInput = { hotel_id }
    if (busca) where.descricao = { contains: busca, mode: 'insensitive' }
    if (ativa !== undefined) where.ativa = ativa

    const [rows, total] = await Promise.all([
      this.db.estacao.findMany({
        where,
        include: { _count: { select: { mesas: true } } },
        orderBy: [{ [ordenar_por]: direcao }, { id: 'asc' }],
        skip: (pagina - 1) * limite,
        take: limite,
      }),
      this.db.estacao.count({ where }),
    ])

    return {
      data: rows.map(map_summary),
      meta: {
        pagina,
        limite,
        total,
        ultima_pagina: Math.max(1, Math.ceil(total / limite)),
      },
    }
  }

  async find_by_id(hotel_id: string, id: string): Promise<Station | null> {
    const row = await this.db.estacao.findFirst({
      where: { id, hotel_id },
      include: WITH_TABLES,
    })
    return row ? map_station(row) : null
  }

  async find_by_descricao(
    hotel_id: string,
    descricao: string
  ): Promise<StationSummary | null> {
    const row = await this.db.estacao.findFirst({
      where: {
        hotel_id,
        descricao: { equals: descricao, mode: 'insensitive' },
      },
      include: { _count: { select: { mesas: true } } },
    })
    return row ? map_summary(row) : null
  }

  async create(hotel_id: string, data: StationData): Promise<Station> {
    try {
      const row = await this.db.estacao.create({
        data: {
          hotel_id,
          descricao: data.descricao,
          mapa_colunas: data.mapa_colunas,
          mapa_linhas: data.mapa_linhas,
          mesas: {
            create: data.mesas.map(mesa => ({
              hotel_id,
              ...table_fields(mesa),
            })),
          },
        },
        include: WITH_TABLES,
      })
      return map_station(row)
    } catch (err) {
      if (is_unique_violation(err)) throw new StationConflictError()
      throw err
    }
  }

  async update_with_tables(
    hotel_id: string,
    id: string,
    data: StationData
  ): Promise<Station | null> {
    try {
      return await this.db.$transaction(async tx => {
        const { count } = await tx.estacao.updateMany({
          where: { id, hotel_id },
          data: {
            descricao: data.descricao,
            mapa_colunas: data.mapa_colunas,
            mapa_linhas: data.mapa_linhas,
          },
        })
        if (count === 0) return null

        const existing = await tx.mesa.findMany({
          where: { estacao_id: id, hotel_id },
          select: { id: true },
        })
        const own_ids = new Set(existing.map(mesa => mesa.id))
        const kept = data.mesas.filter(
          (mesa): mesa is StationTableData & { id: string } =>
            mesa.id !== undefined
        )
        if (kept.some(mesa => !own_ids.has(mesa.id))) {
          throw new StationValidationError('Mesa não pertence a esta estação.')
        }

        await tx.mesa.deleteMany({
          where: {
            estacao_id: id,
            hotel_id,
            id: { notIn: kept.map(mesa => mesa.id) },
          },
        })

        // Two phases so identifications can be swapped between kept tables
        // without hitting the (estacao_id, identificacao) unique index.
        for (const [index, mesa] of kept.entries()) {
          await tx.mesa.updateMany({
            where: { id: mesa.id, estacao_id: id, hotel_id },
            data: { identificacao: `${SWAP_PREFIX}${index}` },
          })
        }
        for (const mesa of kept) {
          await tx.mesa.updateMany({
            where: { id: mesa.id, estacao_id: id, hotel_id },
            data: table_fields(mesa),
          })
        }

        const created = data.mesas.filter(mesa => mesa.id === undefined)
        if (created.length > 0) {
          await tx.mesa.createMany({
            data: created.map(mesa => ({
              hotel_id,
              estacao_id: id,
              ...table_fields(mesa),
            })),
          })
        }

        const row = await tx.estacao.findFirst({
          where: { id, hotel_id },
          include: WITH_TABLES,
        })
        return row ? map_station(row) : null
      })
    } catch (err) {
      if (is_unique_violation(err)) throw new StationConflictError()
      throw err
    }
  }

  async set_active(
    hotel_id: string,
    id: string,
    ativa: boolean
  ): Promise<Station | null> {
    const { count } = await this.db.estacao.updateMany({
      where: { id, hotel_id },
      data: { ativa },
    })
    if (count === 0) return null
    return this.find_by_id(hotel_id, id)
  }

  async count_tables(hotel_id: string, id: string): Promise<number> {
    return this.db.mesa.count({ where: { estacao_id: id, hotel_id } })
  }

  async delete(hotel_id: string, id: string): Promise<void> {
    await this.db.estacao.deleteMany({ where: { id, hotel_id } })
  }
}
