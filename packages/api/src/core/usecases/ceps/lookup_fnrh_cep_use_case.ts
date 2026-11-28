import type { CepLookupResult } from '@hotelmind/contracts'
import { FnrhLinkInvalidoError } from '@/core/errors/reserva_errors'
import type { ICepAddressRepository } from '@/core/repositories/ceps/cep_address.repository'
import type { IReservaRepository } from '@/core/repositories/reservas/reserva_repository'
import type { CepProvider } from '@/core/services/cep_provider'
import { ReservaStatusService } from '@/core/services/reserva_status_service'
import { LookupCepUseCase } from './lookup_cep_use_case'

export interface LookupFnrhCepInput {
  token: string
  cep: string
}

/**
 * CEP lookup for the public FNRH form. The token follows the same validity
 * rules as BuscarFnrhPublicaUseCase (active, status allows the public link,
 * not after check-out); an invalid token looks up nothing.
 */
export class LookupFnrhCepUseCase {
  private readonly lookup_cep: LookupCepUseCase

  constructor(
    private readonly reservas_repo: IReservaRepository,
    cep_repo: ICepAddressRepository,
    provider: CepProvider,
    private readonly status_service: ReservaStatusService = new ReservaStatusService()
  ) {
    this.lookup_cep = new LookupCepUseCase(cep_repo, provider)
  }

  async execute(input: LookupFnrhCepInput): Promise<CepLookupResult> {
    const reserva = await this.reservas_repo.find_by_token_fnrh(input.token)
    if (!reserva?.token_fnrh_ativo) throw new FnrhLinkInvalidoError()
    if (!this.status_service.permite_link_publico(reserva.status)) {
      throw new FnrhLinkInvalidoError()
    }
    const hoje = new Date().toISOString().slice(0, 10)
    if (hoje > reserva.check_out) throw new FnrhLinkInvalidoError()

    return this.lookup_cep.execute(input.cep)
  }
}
