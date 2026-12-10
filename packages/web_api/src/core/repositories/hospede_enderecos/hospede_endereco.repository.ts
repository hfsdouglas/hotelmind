import type { HospedeEndereco } from '@hotelmind/contracts'
import type { ICepAddressSource } from '@/core/repositories/hospede_enderecos/cep_lookup.repository'

/**
 * One address per guest (`hospedes_enderecos`). Every method is scoped by
 * the guest's hotel: an address of another hotel's guest is never read or
 * written. `find_latest_by_cep` is the cross-hotel public CEP fallback.
 */
export interface IHospedeEnderecoRepository extends ICepAddressSource {
  find_by_hospede_id(
    hotel_id: string,
    hospede_id: string
  ): Promise<HospedeEndereco | null>
  /** Addresses of the given guests, keyed by guest id (guests without one are absent). */
  list_by_hospede_ids(
    hotel_id: string,
    hospede_ids: string[]
  ): Promise<Map<string, HospedeEndereco>>
  create(
    hotel_id: string,
    hospede_id: string,
    address: HospedeEndereco
  ): Promise<HospedeEndereco>
  /** Full replace; null when the guest has no address in the hotel. */
  update(
    hotel_id: string,
    hospede_id: string,
    address: HospedeEndereco
  ): Promise<HospedeEndereco | null>
  delete(hotel_id: string, hospede_id: string): Promise<void>
}
