import { Prisma } from 'admin-prisma-client'
import { User } from '@/core/entities/user'
import { UserConflictError } from '@/core/errors/user_errors'
import type {
  ICepAddressSource,
  SavedCepAddress,
} from '@/core/repositories/addresses/cep_lookup.repository'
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

/** A user has at most one address. */
const WITH_ADDRESS = {
  enderecos: { orderBy: { updated_at: 'desc' as const }, take: 1 },
}

function to_user({
  enderecos,
  ...row
}: Prisma.UserGetPayload<{ include: typeof WITH_ADDRESS }>): User {
  return new User({ ...row, endereco: enderecos[0] ?? null })
}

function to_domain_error(error: unknown): unknown {
  return error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
    ? new UserConflictError()
    : error
}

export class PostgresUserRepository
  implements IUserRepository, ICepAddressSource
{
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
    const row = await this.db.user.findUnique({
      where: { id },
      include: WITH_ADDRESS,
    })
    return row ? to_user(row) : null
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.db.user.findUnique({ where: { email } })
    return row ? new User(row) : null
  }

  async create({ endereco, ...data }: CreateUserData): Promise<User> {
    try {
      const row = await this.db.user.create({
        data: {
          ...data,
          enderecos: endereco ? { create: endereco } : undefined,
        },
        include: WITH_ADDRESS,
      })
      return to_user(row)
    } catch (error) {
      throw to_domain_error(error)
    }
  }

  async update(
    id: string,
    { endereco, ...data }: UpdateUserData
  ): Promise<User> {
    try {
      const row = await this.db.user.update({
        where: { id },
        data: {
          ...data,
          enderecos:
            endereco === undefined
              ? undefined
              : { deleteMany: {}, create: endereco ?? undefined },
        },
        include: WITH_ADDRESS,
      })
      return to_user(row)
    } catch (error) {
      throw to_domain_error(error)
    }
  }

  async delete(id: string): Promise<void> {
    await this.db.user.delete({ where: { id } })
  }

  /** Selects only the public address columns. */
  async find_latest_by_cep(cep: string): Promise<SavedCepAddress | null> {
    const row = await this.db.userEndereco.findFirst({
      where: { cep, estrangeiro: false, cmun: { not: null } },
      select: {
        logradouro: true,
        bairro: true,
        cidade: true,
        estado: true,
        cmun: true,
        updated_at: true,
      },
      orderBy: { updated_at: 'desc' },
    })
    return row ? { cep, ...row } : null
  }
}
