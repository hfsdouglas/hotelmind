import type { Hospede, HospedeInput } from '@hotelmind/contracts'
import { normalize_hospede_input } from '@/core/entities/hospede'
import { HospedeDocumentConflictError } from '@/core/errors/hospede_errors'
import type { IHospedeEnderecoRepository } from '@/core/repositories/hospede_enderecos/hospede_endereco.repository'
import type { IHospedeRepository } from '@/core/repositories/hospedes/hospede.repository'

export class CreateHospedeUseCase {
  constructor(
    private readonly hospede_repository: IHospedeRepository,
    private readonly address_repository: IHospedeEnderecoRepository
  ) {}

  async execute(hotel_id: string, input: HospedeInput): Promise<Hospede> {
    const { endereco, ...data } = normalize_hospede_input(input)

    if (data.tipo_documento && data.numero_documento) {
      const existing = await this.hospede_repository.find_by_document(
        hotel_id,
        data.tipo_documento,
        data.numero_documento
      )
      if (existing) throw new HospedeDocumentConflictError()
    }

    const hospede = await this.hospede_repository.create(hotel_id, data)
    const address = endereco
      ? await this.address_repository.create(hotel_id, hospede.id, endereco)
      : null
    return { ...hospede, endereco: address }
  }
}
