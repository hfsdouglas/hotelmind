import { HospedeNotFoundError } from '@/core/errors/hospede_errors'
import type {
  HospedeRecord,
  IHospedeRepository,
} from '@/core/repositories/hospedes/hospede.repository'

/**
 * Resolves the guest a quote/reservation links to, always scoped to the hotel.
 * Fails closed (HospedeNotFoundError) when the guest is unknown, belongs to
 * another hotel or no guest repository was injected.
 */
export async function find_hospede_vinculado(
  hospedes: IHospedeRepository | undefined,
  hotel_id: string,
  hospede_id: string
): Promise<HospedeRecord> {
  const hospede = hospedes
    ? await hospedes.find_by_id(hotel_id, hospede_id)
    : null
  if (!hospede) throw new HospedeNotFoundError()
  return hospede
}
