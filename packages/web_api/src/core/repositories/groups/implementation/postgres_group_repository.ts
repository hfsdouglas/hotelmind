import { Grupo } from '@/core/entities/grupo'
import type {
  CreateGroupData,
  GroupPaginationInput,
  IGroupRepository,
  UpdateGroupData,
} from '@/core/repositories/groups/group.repository'
import type { PaginatedResult } from '@/core/repositories/pagination'
import type { DB } from '@/lib/prisma'

// biome-ignore lint/suspicious/noExplicitAny: Prisma row mapping
function map_group_row(row: any): Grupo {
  const { limite_desconto, permite_desconto_ilimitado, ...rest } = row
  return new Grupo({
    ...rest,
    limite_desconto: limite_desconto,
    permite_desconto_ilimitado: permite_desconto_ilimitado,
  })
}

export class PostgresGroupRepository implements IGroupRepository {
  constructor(private readonly db: DB) {}

  async list(
    hotelId: string,
    pagination: GroupPaginationInput
  ): Promise<PaginatedResult<Grupo>> {
    const {
      pagina,
      limite,
      busca,
      ordenar_por = 'grupo',
      direcao = 'asc',
      status,
    } = pagination

    const where = {
      hotel_id: hotelId,
      ...(busca
        ? { grupo: { contains: busca, mode: 'insensitive' as const } }
        : {}),
      ...(status ? { status } : {}),
    }

    const [rows, total] = await Promise.all([
      this.db.grupo.findMany({
        where,
        orderBy: { [ordenar_por]: direcao },
        skip: (pagina - 1) * limite,
        take: limite,
      }),
      this.db.grupo.count({ where }),
    ])

    return {
      data: rows.map(map_group_row),
      meta: {
        pagina,
        limite,
        total,
        ultima_pagina: Math.max(1, Math.ceil(total / limite)),
      },
    }
  }

  async create(data: CreateGroupData): Promise<Grupo> {
    const row = await this.db.grupo.create({
      data: {
        hotel_id: data.hotel_id,
        grupo: data.grupo,
        descricao: data.descricao ?? null,
        status: data.status ?? 'S',
        master: data.master ?? 'N',
        limite_desconto: data.limite_desconto ?? 0,
        permite_desconto_ilimitado: data.permite_desconto_ilimitado ?? false,
      },
    })
    return map_group_row(row)
  }

  async findById(id: string, hotelId: string): Promise<Grupo | null> {
    const row = await this.db.grupo.findFirst({
      where: { id, hotel_id: hotelId },
    })
    return row ? map_group_row(row) : null
  }

  async listAll(hotelId: string): Promise<Grupo[]> {
    const rows = await this.db.grupo.findMany({ where: { hotel_id: hotelId } })
    return rows.map(map_group_row)
  }

  async update(
    id: string,
    hotelId: string,
    data: UpdateGroupData
  ): Promise<Grupo> {
    const row = await this.db.grupo.update({
      where: { id },
      data: {
        ...(data.grupo !== undefined && { grupo: data.grupo }),
        ...(data.descricao !== undefined && { descricao: data.descricao }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.master !== undefined && { master: data.master }),
        ...(data.limite_desconto !== undefined && {
          limite_desconto: data.limite_desconto,
        }),
        ...(data.permite_desconto_ilimitado !== undefined && {
          permite_desconto_ilimitado: data.permite_desconto_ilimitado,
        }),
      },
    })
    return map_group_row({ ...row, hotel_id: hotelId })
  }

  async delete(id: string, _hotelId: string): Promise<void> {
    await this.db.grupo.delete({ where: { id } })
  }

  async hasLinkedUsers(id: string, hotelId: string): Promise<boolean> {
    const count = await this.db.user.count({
      where: {
        hotel_id: hotelId,
        OR: [
          { grupos_ids: id },
          { grupos_ids: { startsWith: `${id},` } },
          { grupos_ids: { endsWith: `,${id}` } },
          { grupos_ids: { contains: `,${id},` } },
        ],
      },
    })
    return count > 0
  }

  async listRouteIds(hotelId: string, groupIds: string[]): Promise<string[]> {
    if (groupIds.length === 0) return []

    const rows = await this.db.grupoRota.findMany({
      where: { grupo: { id: { in: groupIds }, hotel_id: hotelId } },
      select: { rota_id: true },
      distinct: ['rota_id'],
    })
    return rows.map(r => r.rota_id)
  }

  async syncRoutes(groupId: string, routeIds: string[]): Promise<void> {
    await this.db.$transaction([
      this.db.grupoRota.deleteMany({ where: { grupo_id: groupId } }),
      this.db.grupoRota.createMany({
        data: routeIds.map(rota_id => ({ grupo_id: groupId, rota_id })),
        skipDuplicates: true,
      }),
    ])
  }
}
