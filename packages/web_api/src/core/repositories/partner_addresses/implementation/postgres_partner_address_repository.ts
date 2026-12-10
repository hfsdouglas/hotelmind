import type { SavedCepAddress } from '@/core/repositories/hospede_enderecos/cep_lookup.repository'
import type { IPartnerAddressRepository } from '@/core/repositories/partner_addresses/partner_address.repository'
import type { DB } from '@/lib/prisma'

export class PostgresPartnerAddressRepository
  implements IPartnerAddressRepository
{
  constructor(private readonly db: DB) {}

  /** Cross-hotel on purpose: selects only the public address columns. */
  async find_latest_by_cep(cep: string): Promise<SavedCepAddress | null> {
    const row = await this.db.parceiroEndereco.findFirst({
      where: {
        cep,
        estrangeiro: false,
        cmun: { not: null },
        cidade: { not: null },
        estado: { not: null },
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
    if (!row?.cidade || !row.estado) return null
    return { cep, ...row, cidade: row.cidade, estado: row.estado }
  }
}
