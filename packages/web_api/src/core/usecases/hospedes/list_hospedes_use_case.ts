import type { Hospede } from '@hotelmind/contracts'
import type { IHospedeEnderecoRepository } from '@/core/repositories/hospede_enderecos/hospede_endereco.repository'
import type {
  HospedePaginationInput,
  IHospedeRepository,
} from '@/core/repositories/hospedes/hospede.repository'
import type { PaginatedResult } from '@/core/repositories/pagination'

export class ListHospedesUseCase {
  constructor(
    private readonly hospede_repository: IHospedeRepository,
    private readonly address_repository: IHospedeEnderecoRepository
  ) {}

  async execute(
    hotel_id: string,
    pagination: HospedePaginationInput
  ): Promise<PaginatedResult<Hospede>> {
    const page = await this.hospede_repository.list(hotel_id, {
      ...pagination,
      busca: pagination.busca?.trim() || undefined,
    })
    const addresses = await this.address_repository.list_by_hospede_ids(
      hotel_id,
      page.data.map(hospede => hospede.id)
    )
    return {
      ...page,
      data: page.data.map(hospede => ({
        ...hospede,
        endereco: addresses.get(hospede.id) ?? null,
      })),
    }
  }
}
