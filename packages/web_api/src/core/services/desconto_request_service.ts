import type {
  DescontoDiarioInput,
  DescontoGeralInput,
  DescontoTipo,
} from '@hotelmind/contracts'
import { LimiteDescontoExceededError } from '@/core/errors/desconto_errors'
import { PetsNotAcceptedError } from '@/core/errors/pets_errors'
import type { HotelConfiguracaoRepository } from '@/core/repositories/hotels/hotel_configuracao_repository'
import type { DescontoAuthorizationService } from '@/core/services/desconto_authorization_service'
import {
  type DescontoCalculationResult,
  DescontoService,
} from '@/core/services/desconto_service'
import type { ResolveDescontoPolicyUseCase } from '@/core/usecases/auth/resolve_desconto_policy_use_case'

/** Optional collaborators of quote/reservation use cases (spec 042). */
export interface DescontoDeps {
  hotel_configuration_repo: HotelConfiguracaoRepository
  resolve_policy: ResolveDescontoPolicyUseCase
  authorization_service: DescontoAuthorizationService
}

export interface ApplyDescontoInput {
  hotel_id: string
  user_id?: string | null
  noites: { data: string; valor_diaria: string }[]
  descontos_diarios?: DescontoDiarioInput[] | null
  desconto_geral?: DescontoGeralInput | null
  token_autorizacao_desconto?: string | null
}

export interface ApplyDescontoResult {
  calculation: DescontoCalculationResult
  desconto_tipo: DescontoTipo | null
  desconto_valor: number | null
  desconto_autorizado_por_id: string | null
}

function to_cents(percentual: number): number {
  return Math.round(percentual * 100)
}

/**
 * Applies the per-night / general discount server-side and enforces the
 * effective discount limit of the requesting user (token of a master user
 * required above the limit). Without `deps` only the pricing is applied.
 */
export class DescontoRequestService {
  constructor(
    private readonly deps?: DescontoDeps,
    private readonly desconto_service: DescontoService = new DescontoService()
  ) {}

  async validate_pets(
    hotel_id: string,
    quantidade_pets: number | undefined | null
  ): Promise<void> {
    if (!this.deps || !quantidade_pets || quantidade_pets <= 0) return
    const config =
      await this.deps.hotel_configuration_repo.findByHotelId(hotel_id)
    if (!config?.aceita_pets) throw new PetsNotAcceptedError()
  }

  async apply(input: ApplyDescontoInput): Promise<ApplyDescontoResult> {
    const calculation = this.desconto_service.calculate({
      noites: input.noites.map(n => ({
        data: n.data,
        vlbruto: n.valor_diaria,
      })),
      descontos_diarios: input.descontos_diarios,
      desconto_geral: input.desconto_geral,
    })

    const desconto_autorizado_por_id = await this.require_authorization(
      input,
      calculation.percentual_maximo_efetivo
    )

    const general = input.desconto_geral ?? null
    return {
      calculation,
      desconto_tipo: general?.tipo ?? null,
      desconto_valor: general?.valor ?? null,
      desconto_autorizado_por_id,
    }
  }

  private async require_authorization(
    input: ApplyDescontoInput,
    percentual_efetivo: number
  ): Promise<string | null> {
    if (!this.deps || percentual_efetivo <= 0) return null

    const { hotel_id, user_id } = input
    const policy = user_id
      ? await this.deps.resolve_policy.execute({ hotel_id, user_id })
      : { master: false, desconto_ilimitado: false, limite_desconto: 0 }

    if (
      policy.desconto_ilimitado ||
      to_cents(percentual_efetivo) <= to_cents(policy.limite_desconto)
    ) {
      return null
    }

    if (!user_id || !input.token_autorizacao_desconto) {
      throw new LimiteDescontoExceededError()
    }

    const { master_id } = this.deps.authorization_service.validate(
      input.token_autorizacao_desconto,
      { hotel_id, requester_id: user_id }
    )

    // The authorizing user must still be a master of this hotel.
    const master_policy = await this.deps.resolve_policy.execute({
      hotel_id,
      user_id: master_id,
    })
    if (!master_policy.master) throw new LimiteDescontoExceededError()

    return master_id
  }
}
