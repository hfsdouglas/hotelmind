import type { ICepAddressRepository } from '@/core/repositories/ceps/cep_address.repository'
import type { CepAddress } from '@/core/services/cep_provider'

/** A full saved address row: the projection fields plus any owner data. */
export type StoredCepAddressRow = {
  cep: string | null
  logradouro: string | null
  bairro: string | null
  cidade: string | null
  estado: string | null
  cmun: string | null
  estrangeiro: boolean
  updated_at: Date
} & Record<string, unknown>

export class InMemoryCepAddressRepository implements ICepAddressRepository {
  items: StoredCepAddressRow[] = []
  calls: string[] = []

  async find_by_cep(cep: string): Promise<CepAddress | null> {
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
    if (!row) return null
    return {
      cep: cep,
      logradouro: row.logradouro,
      bairro: row.bairro,
      cidade: row.cidade as string,
      estado: row.estado as string,
      cmun: row.cmun,
    }
  }
}
