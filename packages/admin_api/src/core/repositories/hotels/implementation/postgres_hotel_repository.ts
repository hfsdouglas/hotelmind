import type {
  CategoriaHotel,
  CoberturaEstacionamento,
  TipoEstacionamento,
  TipoWifi,
} from '@hotelmind/contracts'
import type { Hotel as HotelRow } from 'admin-prisma-client'
import { Hotel } from '@/core/entities/hotel'
import type {
  CreateHotelData,
  HotelPaginationInput,
  IHotelRepository,
  UpdateHotelData,
} from '@/core/repositories/hotels/hotel.repository'
import type { PaginatedResult } from '@/core/repositories/pagination'
import type { DB } from '@/lib/prisma'

function to_number(value: { toNumber(): number } | null): number | null {
  return value === null ? null : value.toNumber()
}

/** Narrows the string columns to their unions and Decimal columns to number. */
function to_hotel(row: HotelRow): Hotel {
  return new Hotel({
    ...row,
    categoria: row.categoria as CategoriaHotel,
    tipo_estacionamento: row.tipo_estacionamento as TipoEstacionamento,
    cobertura_estacionamento:
      row.cobertura_estacionamento as CoberturaEstacionamento,
    tipo_wifi: row.tipo_wifi as TipoWifi,
    peso_maximo_pet_kg: to_number(row.peso_maximo_pet_kg),
    taxa_higienizacao_fumo: to_number(row.taxa_higienizacao_fumo),
    valor_diaria_estacionamento: to_number(row.valor_diaria_estacionamento),
  })
}

export class PostgresHotelRepository implements IHotelRepository {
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
      data: rows.map(to_hotel),
      meta: { pagina, limite, total, ultima_pagina: Math.ceil(total / limite) },
    }
  }

  async findById(id: string): Promise<Hotel | null> {
    const row = await this.db.hotel.findUnique({ where: { id } })
    return row ? to_hotel(row) : null
  }

  async create(data: CreateHotelData): Promise<Hotel> {
    const row = await this.db.hotel.create({
      data: { ...data, status: data.status ?? 'S' },
    })
    return to_hotel(row)
  }

  async update(id: string, data: UpdateHotelData): Promise<Hotel> {
    const row = await this.db.hotel.update({ where: { id }, data })
    return to_hotel(row)
  }

  async delete(id: string): Promise<void> {
    await this.db.hotel.delete({ where: { id } })
  }
}
