import type { HospedeLookupResult } from '@hotelmind/contracts'
import type { IHospedeEnderecoRepository } from '@/core/repositories/hospede_enderecos/hospede_endereco.repository'
import type {
  ContatoHospedeQuery,
  IHospedeRepository,
} from '@/core/repositories/hospedes/hospede.repository'

export interface ContatoHospedeInput {
  telefone?: string
  email?: string
}

/** Same rule as the guest entity: digits, or `+` and digits when international. */
function normalize_phone(value: string): string {
  const trimmed = value.trim()
  const digits = trimmed.replace(/\D/g, '')
  return trimmed.startsWith('+') ? `+${digits}` : digits
}

function to_query(input: ContatoHospedeInput): ContatoHospedeQuery | null {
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
export class LookupHospedeByContatoUseCase {
  constructor(
    private readonly hospede_repository: IHospedeRepository,
    private readonly address_repository: IHospedeEnderecoRepository
  ) {}

  async execute(
    hotel_id: string,
    input: ContatoHospedeInput
  ): Promise<HospedeLookupResult> {
    const query = to_query(input)
    if (!query) return { hospede: null, ambiguo: false }

    const matches = await this.hospede_repository.find_by_contact(
      hotel_id,
      query,
      2
    )
    if (matches.length === 0) return { hospede: null, ambiguo: false }
    if (matches.length > 1) return { hospede: null, ambiguo: true }

    const [hospede] = matches
    const address = await this.address_repository.find_by_hospede_id(
      hotel_id,
      hospede.id
    )
    return { hospede: { ...hospede, endereco: address }, ambiguo: false }
  }
}
