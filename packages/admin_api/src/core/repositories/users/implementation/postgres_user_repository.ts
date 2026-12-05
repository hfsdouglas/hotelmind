import { Prisma } from 'admin-prisma-client'
import { User } from '@/core/entities/user'
import { UserConflictError } from '@/core/errors/user_errors'
import type {
  PaginatedResult,
  PaginationInput,
} from '@/core/repositories/pagination'
import type {
  CreateUserData,
  IUserRepository,
  UpdateUserData,
} from '@/core/repositories/users/user.repository'
import type { DB } from '@/lib/prisma'

function to_domain_error(error: unknown): unknown {
  return error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
    ? new UserConflictError()
    : error
}

export class PostgresUserRepository implements IUserRepository {
  constructor(private readonly db: DB) {}

  async list(params: PaginationInput): Promise<PaginatedResult<User>> {
    const { pagina, limite, busca, ordenar_por, direcao } = params

    const where = busca
      ? {
          OR: [
            {
              nome_completo: { contains: busca, mode: 'insensitive' as const },
            },
            { email: { contains: busca, mode: 'insensitive' as const } },
            { cpf: { contains: busca } },
          ],
        }
      : {}

    const [rows, total] = await Promise.all([
      this.db.user.findMany({
        where,
        orderBy: { [ordenar_por ?? 'nome_completo']: direcao ?? 'asc' },
        skip: (pagina - 1) * limite,
        take: limite,
        omit: { avatar: true },
      }),
      this.db.user.count({ where }),
    ])

    return {
      data: rows.map(row => new User(row)),
      meta: {
        pagina,
        limite,
        total,
        ultima_pagina: Math.max(1, Math.ceil(total / limite)),
      },
    }
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.db.user.findUnique({ where: { id } })
    return row ? new User(row) : null
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.db.user.findUnique({ where: { email } })
    return row ? new User(row) : null
  }

  async create(data: CreateUserData): Promise<User> {
    try {
      return new User(await this.db.user.create({ data }))
    } catch (error) {
      throw to_domain_error(error)
    }
  }

  async update(id: string, data: UpdateUserData): Promise<User> {
    try {
      return new User(await this.db.user.update({ where: { id }, data }))
    } catch (error) {
      throw to_domain_error(error)
    }
  }

  async delete(id: string): Promise<void> {
    await this.db.user.delete({ where: { id } })
  }
}
