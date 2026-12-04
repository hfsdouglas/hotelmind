import type { GuestLookupResult } from '@hotelmind/contracts'
import type { IGuestAddressRepository } from '@/core/repositories/guest_addresses/guest_address.repository'
import type {
  GuestContactQuery,
  IGuestRepository,
} from '@/core/repositories/guests/guest.repository'

export interface GuestContactInput {
  telefone?: string
  email?: string
}

/** Same rule as the guest entity: digits, or `+` and digits when international. */
function normalize_phone(value: string): string {
  const trimmed = value.trim()
  const digits = trimmed.replace(/\D/g, '')
  return trimmed.startsWith('+') ? `+${digits}` : digits
}

function to_query(input: GuestContactInput): GuestContactQuery | null {
  if (input.telefone !== undefined) {
    const telefone = normalize_phone(input.telefone)
    return telefone.replace('+', '') ? { telefone } : null
  }
  if (input.email !== undefined) {
    const email = input.email.trim()
    return email ? { email } : null
  }
  return null
}

/** Exact contact lookup: fills only on a single match, flags 2+ as ambiguous. */
export class LookupGuestByContactUseCase {
  constructor(
    private readonly guest_repository: IGuestRepository,
    private readonly address_repository: IGuestAddressRepository
  ) {}

  async execute(
    hotel_id: string,
    input: GuestContactInput
  ): Promise<GuestLookupResult> {
    const query = to_query(input)
    if (!query) return { guest: null, ambiguous: false }

    const matches = await this.guest_repository.find_by_contact(
      hotel_id,
      query,
      2
    )
    if (matches.length === 0) return { guest: null, ambiguous: false }
    if (matches.length > 1) return { guest: null, ambiguous: true }

    const [guest] = matches
    const address = await this.address_repository.find_by_guest_id(
      hotel_id,
      guest.id
    )
    return { guest: { ...guest, endereco: address }, ambiguous: false }
  }
}
