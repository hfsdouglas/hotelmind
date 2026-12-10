import {
  HospedeNotFoundError,
  VinculoHospedeedToQuotesError,
  VinculoHospedeedToReservationsError,
} from '@/core/errors/hospede_errors'
import type { IHospedeEnderecoRepository } from '@/core/repositories/hospede_enderecos/hospede_endereco.repository'
import type { IHospedeRepository } from '@/core/repositories/hospedes/hospede.repository'

export class DeleteHospedeUseCase {
  constructor(
    private readonly hospede_repository: IHospedeRepository,
    private readonly address_repository: IHospedeEnderecoRepository
  ) {}

  async execute(hotel_id: string, id: string): Promise<void> {
    const hospede = await this.hospede_repository.find_by_id(hotel_id, id)
    if (!hospede) throw new HospedeNotFoundError()

    const links = await this.hospede_repository.count_reservation_links(
      hotel_id,
      id
    )
    if (links > 0) throw new VinculoHospedeedToReservationsError(links)

    const quote_links = await this.hospede_repository.count_quote_links(
      hotel_id,
      id
    )
    if (quote_links > 0) throw new VinculoHospedeedToQuotesError(quote_links)

    await this.address_repository.delete(hotel_id, id)
    await this.hospede_repository.delete(hotel_id, id)
  }
}
