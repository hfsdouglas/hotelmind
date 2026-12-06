import type {
  CategoriaHotel,
  CoberturaEstacionamento,
  TipoEstacionamento,
  TipoWifi,
} from '@hotelmind/contracts'
import type { Hotel as HotelRow } from '@prisma/client'
import { Hotel } from '@/core/entities/hotel'
import type { IHotelRepository } from '@/core/repositories/hotels/hotel.repository'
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

  async findById(id: string): Promise<Hotel | null> {
    const row = await this.db.hotel.findUnique({ where: { id } })
    return row ? to_hotel(row) : null
  }

  async create({ endereco, ...hotel }: Hotel): Promise<void> {
    await this.db.hotel.create({
      data: {
        id: hotel.id,
        nome_hotel: hotel.nome_hotel,
        nome_fantasia: hotel.nome_fantasia,
        razao_social: hotel.razao_social,
        cnpj: hotel.cnpj,
        email_comercial: hotel.email_comercial,
        telefone_comercial: hotel.telefone_comercial,
        celular: hotel.celular,
        website: hotel.website,
        status: hotel.status,
        enderecos: endereco ? { create: { ...endereco } } : undefined,
      },
    })
  }
}
