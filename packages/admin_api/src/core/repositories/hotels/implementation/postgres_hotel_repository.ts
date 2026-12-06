import type { Prisma } from 'admin-prisma-client'
import { Hotel } from '@/core/entities/hotel'
import type {
  ICepAddressSource,
  SavedCepAddress,
} from '@/core/repositories/addresses/cep_lookup.repository'
import type {
  CreateHotelData,
  HotelPaginationInput,
  IHotelRepository,
  UpdateHotelData,
} from '@/core/repositories/hotels/hotel.repository'
import type { PaginatedResult } from '@/core/repositories/pagination'
import type { DB } from '@/lib/prisma'

/** The form edits a single address per hotel. */
const WITH_ADDRESS = {
  enderecos: { orderBy: { updated_at: 'desc' as const }, take: 1 },
}

function to_hotel({
  enderecos,
  ...row
}: Prisma.HotelGetPayload<{ include: typeof WITH_ADDRESS }>): Hotel {
  return new Hotel({ ...row, endereco: enderecos[0] ?? null })
}

export class PostgresHotelRepository
  implements IHotelRepository, ICepAddressSource
{
  constructor(private readonly db: DB) {}

  async list(params: HotelPaginationInput): Promise<PaginatedResult<Hotel>> {
    const { pagina, limite, busca, ordenar_por, direcao, status } = params
    const skip = (pagina - 1) * limite

    const where = {
      ...(busca
        ? {
            OR: [
              { nome_hotel: { contains: busca, mode: 'insensitive' as const } },
              {
                nome_fantasia: {
                  contains: busca,
                  mode: 'insensitive' as const,
                },
              },
              { cnpj: { contains: busca } },
            ],
          }
        : {}),
      ...(status ? { status } : {}),
    }

    const orderBy = ordenar_por
      ? { [ordenar_por]: direcao ?? 'asc' }
      : { nome_hotel: 'asc' as const }

    const [rows, total] = await Promise.all([
      this.db.hotel.findMany({ where, skip, take: limite, orderBy }),
      this.db.hotel.count({ where }),
    ])

    return {
      data: rows.map(row => new Hotel(row)),
      meta: { pagina, limite, total, ultima_pagina: Math.ceil(total / limite) },
    }
  }

  async findById(id: string): Promise<Hotel | null> {
    const row = await this.db.hotel.findUnique({
      where: { id },
      include: WITH_ADDRESS,
    })
    return row ? to_hotel(row) : null
  }

  async create({ endereco, ...data }: CreateHotelData): Promise<Hotel> {
    const row = await this.db.hotel.create({
      data: {
        ...data,
        status: data.status ?? 'S',
        enderecos: endereco ? { create: endereco } : undefined,
      },
      include: WITH_ADDRESS,
    })
    return to_hotel(row)
  }

  async update(
    id: string,
    { endereco, ...data }: UpdateHotelData
  ): Promise<Hotel> {
    const row = await this.db.hotel.update({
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
    return to_hotel(row)
  }

  async delete(id: string): Promise<void> {
    await this.db.hotel.delete({ where: { id } })
  }

  /** Selects only the public address columns. */
  async find_latest_by_cep(cep: string): Promise<SavedCepAddress | null> {
    const row = await this.db.hotelEndereco.findFirst({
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
