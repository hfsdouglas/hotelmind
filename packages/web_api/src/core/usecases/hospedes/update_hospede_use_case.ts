import type { Hospede, HospedeInput } from '@hotelmind/contracts'
import { normalize_hospede_input } from '@/core/entities/hospede'
import {
  HospedeDocumentConflictError,
  HospedeNotFoundError,
} from '@/core/errors/hospede_errors'
import type { IHospedeEnderecoRepository } from '@/core/repositories/hospede_enderecos/hospede_endereco.repository'
import type { IHospedeRepository } from '@/core/repositories/hospedes/hospede.repository'

export class UpdateHospedeUseCase {
  constructor(
    private readonly hospede_repository: IHospedeRepository,
    private readonly address_repository: IHospedeEnderecoRepository
  ) {}

  /** Full replace: omitted optional fields (endereco included) become null. */
  async execute(
    hotel_id: string,
    id: string,
    input: HospedeInput
  ): Promise<Hospede> {
    const current = await this.hospede_repository.find_by_id(hotel_id, id)
    if (!current) throw new HospedeNotFoundError()

    const { endereco, ...data } = normalize_hospede_input(input)

    if (data.tipo_documento && data.numero_documento) {
      const existing = await this.hospede_repository.find_by_document(
        hotel_id,
        data.tipo_documento,
        data.numero_documento
      )
      if (existing && existing.id !== id) {
        throw new HospedeDocumentConflictError()
      }
    }

    const updated = await this.hospede_repository.update(hotel_id, id, data)
    if (!updated) throw new HospedeNotFoundError()

    if (!endereco) {
      await this.address_repository.delete(hotel_id, id)
      return { ...updated, endereco: null }
    }
    const address =
      (await this.address_repository.update(hotel_id, id, endereco)) ??
      (await this.address_repository.create(hotel_id, id, endereco))
    return { ...updated, endereco: address }
  }
}
