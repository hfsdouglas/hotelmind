import type { Hospede } from '@hotelmind/contracts'
import { HospedeNotFoundError } from '@/core/errors/hospede_errors'
import type { IHospedeEnderecoRepository } from '@/core/repositories/hospede_enderecos/hospede_endereco.repository'
import type { IHospedeRepository } from '@/core/repositories/hospedes/hospede.repository'

export class GetHospedeUseCase {
  constructor(
    private readonly hospede_repository: IHospedeRepository,
    private readonly address_repository: IHospedeEnderecoRepository
  ) {}

  async execute(hotel_id: string, id: string): Promise<Hospede> {
    const hospede = await this.hospede_repository.find_by_id(hotel_id, id)
    if (!hospede) throw new HospedeNotFoundError()
    const address = await this.address_repository.find_by_hospede_id(
      hotel_id,
      id
    )
    return { ...hospede, endereco: address }
  }
}
