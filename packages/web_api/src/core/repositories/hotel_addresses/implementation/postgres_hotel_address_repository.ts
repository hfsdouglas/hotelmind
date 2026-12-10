import type { SavedCepAddress } from '@/core/repositories/hospede_enderecos/cep_lookup.repository'
import type { IHotelAddressRepository } from '@/core/repositories/hotel_addresses/hotel_address.repository'
import type { DB } from '@/lib/prisma'

export class PostgresHotelAddressRepository implements IHotelAddressRepository {
  constructor(private readonly db: DB) {}

  /** Cross-hotel on purpose: selects only the public address columns. */
  async find_latest_by_cep(cep: string): Promise<SavedCepAddress | null> {
    const row = await this.db.hotelEndereco.findFirst({
      where: {
        cep,
        estrangeiro: false,
        cmun: { not: null },
      },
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
