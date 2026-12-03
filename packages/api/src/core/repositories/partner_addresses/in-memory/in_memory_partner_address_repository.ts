import type { SavedCepAddress } from '@/core/repositories/guest_addresses/cep_lookup.repository'
import type { IPartnerAddressRepository } from '@/core/repositories/partner_addresses/partner_address.repository'

/** A full saved address row: the public fields plus any owner data. */
export type StoredPartnerAddressRow = {
  cep: string | null
  logradouro: string | null
  bairro: string | null
  cidade: string | null
  estado: string | null
  cmun: string | null
  estrangeiro: boolean
  updated_at: Date
} & Record<string, unknown>

export class InMemoryPartnerAddressRepository
  implements IPartnerAddressRepository
{
  items: StoredPartnerAddressRow[] = []
  calls: string[] = []

  async find_latest_by_cep(cep: string): Promise<SavedCepAddress | null> {
    this.calls.push(cep)
    const [row] = this.items
      .filter(
        item =>
          item.cep === cep &&
          item.estrangeiro === false &&
          item.cmun !== null &&
          item.cidade !== null &&
          item.estado !== null
      )
      .sort((a, b) => b.updated_at.getTime() - a.updated_at.getTime())
    if (!row?.cidade || !row.estado) return null
    return {
      cep,
      logradouro: row.logradouro,
      bairro: row.bairro,
      cidade: row.cidade,
      estado: row.estado,
      cmun: row.cmun,
      updated_at: row.updated_at,
    }
  }
}
