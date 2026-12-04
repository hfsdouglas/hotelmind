import { User } from '@/core/entities/user'
import type {
  PaginatedResult,
  PaginationInput,
} from '@/core/repositories/pagination'
import type { IUserRepository } from '@/core/repositories/users/user.repository'
import type { DB } from '@/lib/prisma'

function toUser(row: {
  id: string
  hotel_id: string
  nome_completo: string
  email: string
  senha: string
  nascimento: Date
  genero: string
  celular: string
  cpf: string
  rg: string | null
  grupos_ids: string | null
  avatar?: string | null
  created_at: Date
  updated_at: Date
}): User {
  return new User(row)
}

export class PostgresUserRepository implements IUserRepository {
  constructor(private readonly db: DB) {}

  async list(
    hotelId: string,
    pagination: PaginationInput
  ): Promise<PaginatedResult<User>> {
    const {
      pagina,
      limite,
      busca,
      ordenar_por = 'nome_completo',
      direcao = 'asc',
    } = pagination

    const where = {
      hotel_id: hotelId,
      ...(busca
        ? {
            OR: [
              {
                nome_completo: {
                  contains: busca,
                  mode: 'insensitive' as const,
                },
              },
              { email: { contains: busca, mode: 'insensitive' as const } },
              { cpf: { contains: busca } },
            ],
          }
        : {}),
    }

    const [rows, total] = await Promise.all([
      this.db.user.findMany({
        where,
        orderBy: { [ordenar_por]: direcao },
        skip: (pagina - 1) * limite,
        take: limite,
        omit: { avatar: true },
      }),
      this.db.user.count({ where }),
    ])

    return {
      data: rows.map(toUser),
      meta: {
        pagina,
        limite,
        total,
        ultima_pagina: Math.max(1, Math.ceil(total / limite)),
      },
    }
  }

  async findById(id: string, hotelId: string): Promise<User | null> {
    const row = await this.db.user.findFirst({
      where: { id, hotel_id: hotelId },
    })
    return row ? toUser(row) : null
  }
}
