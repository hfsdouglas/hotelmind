import { HotelTema } from '@/core/entities/hotel_tema'
import type { DB } from '@/lib/prisma'
import type { IHotelTemaRepository } from '../hotel_tema_repository'

export class PostgresHotelTemaRepository implements IHotelTemaRepository {
  constructor(private readonly db: DB) {}

  async find_by_hotel_id(hotel_id: string): Promise<HotelTema | null> {
    const row = await this.db.hotelTema.findUnique({ where: { hotel_id } })
    return row ? new HotelTema(row) : null
  }
}
