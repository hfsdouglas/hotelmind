import type { GuestAddress } from '@hotelmind/contracts'
import type { ICepAddressSource } from '@/core/repositories/guest_addresses/cep_lookup.repository'

/**
 * One address per guest (`hospedes_enderecos`). Every method is scoped by
 * the guest's hotel: an address of another hotel's guest is never read or
 * written. `find_latest_by_cep` is the cross-hotel public CEP fallback.
 */
export interface IGuestAddressRepository extends ICepAddressSource {
  find_by_guest_id(
    hotel_id: string,
    guest_id: string
  ): Promise<GuestAddress | null>
  /** Addresses of the given guests, keyed by guest id (guests without one are absent). */
  list_by_guest_ids(
    hotel_id: string,
    guest_ids: string[]
  ): Promise<Map<string, GuestAddress>>
  create(
    hotel_id: string,
    guest_id: string,
    address: GuestAddress
  ): Promise<GuestAddress>
  /** Full replace; null when the guest has no address in the hotel. */
  update(
    hotel_id: string,
    guest_id: string,
    address: GuestAddress
  ): Promise<GuestAddress | null>
  delete(hotel_id: string, guest_id: string): Promise<void>
}
