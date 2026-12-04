import { GuestNotFoundError } from '@/core/errors/guest_errors'
import type {
  GuestRecord,
  IGuestRepository,
} from '@/core/repositories/guests/guest.repository'

/**
 * Resolves the guest a quote/reservation links to, always scoped to the hotel.
 * Fails closed (GuestNotFoundError) when the guest is unknown, belongs to
 * another hotel or no guest repository was injected.
 */
export async function find_linked_guest(
  guests: IGuestRepository | undefined,
  hotel_id: string,
  hospede_id: string
): Promise<GuestRecord> {
  const guest = guests ? await guests.find_by_id(hotel_id, hospede_id) : null
  if (!guest) throw new GuestNotFoundError()
  return guest
}
