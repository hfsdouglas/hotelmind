import type { GuestAddress } from '@hotelmind/contracts'
import type { SavedCepAddress } from '@/core/repositories/guest_addresses/cep_lookup.repository'
import type { IGuestAddressRepository } from '@/core/repositories/guest_addresses/guest_address.repository'

export type StoredGuestAddress = GuestAddress & {
  hotel_id: string
  guest_id: string
  updated_at: Date
}

export class InMemoryGuestAddressRepository implements IGuestAddressRepository {
  items: StoredGuestAddress[] = []
  /** CEPs asked through `find_latest_by_cep` (fallback). */
  cep_calls: string[] = []

  /** Sync read for other in-memory fakes that join the guest address. */
  get(guest_id: string): GuestAddress | null {
    const row = this.items.find(item => item.guest_id === guest_id)
    return row ? to_address(row) : null
  }

  async find_by_guest_id(
    hotel_id: string,
    guest_id: string
  ): Promise<GuestAddress | null> {
    const row = this.find_row(hotel_id, guest_id)
    return row ? to_address(row) : null
  }

  async list_by_guest_ids(
    hotel_id: string,
    guest_ids: string[]
  ): Promise<Map<string, GuestAddress>> {
    return new Map(
      this.items
        .filter(
          item =>
            item.hotel_id === hotel_id && guest_ids.includes(item.guest_id)
        )
        .map(item => [item.guest_id, to_address(item)])
    )
  }

  async create(
    hotel_id: string,
    guest_id: string,
    address: GuestAddress
  ): Promise<GuestAddress> {
    const row = { ...address, hotel_id, guest_id, updated_at: new Date() }
    this.items.push(row)
    return to_address(row)
  }

  async update(
    hotel_id: string,
    guest_id: string,
    address: GuestAddress
  ): Promise<GuestAddress | null> {
    const row = this.find_row(hotel_id, guest_id)
    if (!row) return null
    Object.assign(row, address, { updated_at: new Date() })
    return to_address(row)
  }

  async delete(hotel_id: string, guest_id: string): Promise<void> {
    this.items = this.items.filter(
      item => !(item.hotel_id === hotel_id && item.guest_id === guest_id)
    )
  }

  async find_latest_by_cep(cep: string): Promise<SavedCepAddress | null> {
    this.cep_calls.push(cep)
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

  private find_row(hotel_id: string, guest_id: string) {
    return this.items.find(
      item => item.hotel_id === hotel_id && item.guest_id === guest_id
    )
  }
}

function to_address({
  hotel_id: _hotel_id,
  guest_id: _guest_id,
  updated_at: _updated_at,
  ...address
}: StoredGuestAddress): GuestAddress {
  return { ...address }
}
